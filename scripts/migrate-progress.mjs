#!/usr/bin/env node
// Tách tiến độ cũ (một doc gom mọi thứ mỗi buổi) thành các collection phẳng.
//
//   node scripts/migrate-progress.mjs --dry          chỉ in ra sẽ chép gì
//   node scripts/migrate-progress.mjs                CHÉP progress/{uid}/days/{slug} → words / answers / exams
//   node scripts/migrate-progress.mjs --delete-old   gỡ phần cũ (vocab/star/listen/exams) khỏi doc buổi
//
// Hình dạng mới: services/progressShape.js. Chép chứ không di chuyển: bản web cũ còn đọc
// phần gom cho tới khi bản mới được deploy, nên gỡ phần cũ là một bước RIÊNG, chạy sau khi
// đã deploy và đã publish firestore.rules mới. Chạy lại bao nhiêu lần cũng được:
//   - doc phẳng đã có và MỚI hơn thì giữ nguyên (không đè lên thứ người học vừa ghi);
//   - nên chạy lại ngay sau khi deploy để bắt những gì bản cũ còn ghi trong lúc chờ.
// --delete-old từ chối chạy nếu còn mục cũ chưa có doc phẳng tương ứng.
//
// Cần service account key ở .cache/firebase-admin.json (xem push-content.mjs).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { diffDay } from '../services/progressShape.js';

const KEY_PATH = path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const LEGACY = ['vocab', 'star', 'listen', 'exams'];

if (!existsSync(KEY_PATH)) {
  console.error(`Thiếu service account key: ${path.relative(process.cwd(), KEY_PATH)}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(KEY_PATH, 'utf8'))) });
const store = getFirestore();

const plan = []; // { ref, data, kind }
const missing = [];
let legacyDocs = 0;

for (const userRef of await store.collection('progress').listDocuments()) {
  const uid = userRef.id;
  for (const dayDoc of (await userRef.collection('days').get()).docs) {
    const slug = dayDoc.id;
    const legacy = dayDoc.data();
    if (!LEGACY.some((k) => legacy[k] && Object.keys(legacy[k]).length)) continue;
    legacyDocs += 1;

    const diff = diffDay(slug, { ...legacy, dictation: {} }, {}); // dictation ở lại doc buổi
    const groups = { vocabulary: diff.vocabulary, answers: diff.answers, exams: diff.exams };
    for (const [col, entries] of Object.entries(groups)) {
      const refs = Object.keys(entries).map((id) => userRef.collection(col).doc(id));
      const existing = refs.length ? await store.getAll(...refs) : [];
      existing.forEach((snap, i) => {
        const id = refs[i].id;
        const data = entries[id];
        if (deleteOld) { if (!snap.exists) missing.push(`${uid}/${col}/${id}`); return; }
        // Đã có doc phẳng mới hơn → giữ; chép chồng lên là làm mất thao tác mới của người học.
        if (snap.exists && (snap.data().updatedAt || '') >= data.updatedAt) return;
        plan.push({ ref: refs[i], data, kind: col, uid, slug });
      });
    }
  }
}

console.log(`tiến độ cũ: ${legacyDocs} doc buổi còn phần gom`);

if (deleteOld) {
  if (missing.length) {
    console.error(`✖ ${missing.length} mục cũ chưa có doc phẳng (${missing.slice(0, 5).join(', ')}…) — chạy bước chép trước.`);
    process.exit(1);
  }
  let n = 0;
  for (const userRef of await store.collection('progress').listDocuments()) {
    for (const dayDoc of (await userRef.collection('days').get()).docs) {
      const has = LEGACY.filter((k) => k in dayDoc.data());
      if (!has.length) continue;
      n += 1;
      if (!dry) await dayDoc.ref.update(Object.fromEntries(has.map((k) => [k, FieldValue.delete()])));
    }
  }
  console.log(`${dry ? '(dry) ' : ''}✓ đã gỡ phần cũ khỏi ${n} doc buổi`);
} else {
  const count = (kind) => plan.filter((p) => p.kind === kind).length;
  console.log(`cần chép: vocabulary ${count('vocabulary')}, answers ${count('answers')}, exams ${count('exams')}`);
  for (const [k, v] of Object.entries(plan.reduce((acc, p) => ({ ...acc, [`${p.uid.slice(0, 8)} ${p.slug}`]: (acc[`${p.uid.slice(0, 8)} ${p.slug}`] || 0) + 1 }), {}))) console.log(`  ${k}: ${v} doc`);
  if (!dry) {
    for (let i = 0; i < plan.length; i += 400) {
      const batch = store.batch();
      for (const p of plan.slice(i, i + 400)) batch.set(p.ref, p.data, { merge: true });
      await batch.commit();
    }
  }
  console.log(dry ? '(--dry: chưa ghi gì)' : `✓ đã chép ${plan.length} doc`);
}
