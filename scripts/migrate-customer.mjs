#!/usr/bin/env node
// Đổi tên collection `leaderboard` thành `customer`.
//
//   node scripts/migrate-customer.mjs --dry          chỉ in ra sẽ chép gì
//   node scripts/migrate-customer.mjs                CHÉP leaderboard/{uid} → customer/{uid} (merge)
//   node scripts/migrate-customer.mjs --delete-old   xoá collection `leaderboard` cũ
//
// Chép chứ không di chuyển: bản web cũ còn đọc `leaderboard` cho tới khi bản mới
// được deploy, nên xoá collection cũ là một bước RIÊNG, chạy sau khi đã deploy xong
// và đã publish firestore.rules mới. Chạy lại bao nhiêu lần cũng được — chép là merge,
// không đè lên tuỳ chọn (lastPhase, locale, palette) người học đã ghi vào `customer`.
//
// Cần service account key ở .cache/firebase-admin.json (xem push-content.mjs).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const KEY_PATH = path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const FIELDS = ['name', 'photo', 'score', 'updatedAt'];

if (!existsSync(KEY_PATH)) {
  console.error(`Thiếu service account key: ${path.relative(process.cwd(), KEY_PATH)}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(KEY_PATH, 'utf8'))) });
const store = getFirestore();

const old = await store.collection('leaderboard').get();
console.log(`leaderboard: ${old.size} doc`);

if (deleteOld) {
  const missing = [];
  for (const d of old.docs) if (!(await store.doc(`customer/${d.id}`).get()).exists) missing.push(d.id);
  if (missing.length) {
    console.error(`✖ ${missing.length} doc chưa có bên customer (${missing.slice(0, 5).join(', ')}…) — chạy bước chép trước.`);
    process.exit(1);
  }
  for (const d of old.docs) if (!dry) await d.ref.delete();
  console.log(`${dry ? '(dry) ' : ''}✓ đã xoá ${old.size} doc của collection leaderboard`);
} else {
  for (const d of old.docs) {
    const data = d.data();
    const copy = Object.fromEntries(FIELDS.filter((f) => data[f] !== undefined).map((f) => [f, data[f]]));
    console.log(`  leaderboard/${d.id} → customer/${d.id}  score=${copy.score}`);
    if (!dry) await store.doc(`customer/${d.id}`).set(copy, { merge: true });
  }
  console.log(dry ? '(dry: chưa ghi gì cả)' : `✓ đã chép ${old.size} doc sang customer`);
}
