#!/usr/bin/env node
// Chuyển tiến độ cũ sang kho phẳng khoá theo item (xem services/progressShape.js).
//
//   node scripts/migrate-progress.mjs --dry          chỉ in ra sẽ ghi gì
//   node scripts/migrate-progress.mjs                GHI doc phẳng: vocabulary / answers / dictation / exams
//   node scripts/migrate-progress.mjs --delete-old   gỡ phần cũ (doc theo buổi + trường `day`/`set`)
//
// Nguồn cũ gồm hai dạng:
//   1. progress/{uid}/days/{slug}   một doc gom mọi thứ của một buổi (vocab, star, listen, dictation, exams)
//   2. progress/{uid}/vocabulary|answers|exams/{id}  doc phẳng đã có `day` và chưa có `syncedAt`
//
// Với mỗi người: gộp hai nguồn theo TỪNG MỤC (cùng luật với app, features/progress/merge.js) rồi ghi doc
// phẳng kèm `syncedAt` — thứ máy khác dùng để chỉ kéo phần mới. Chỉ ghi doc nào chưa khớp, nên chạy lại bao
// nhiêu lần cũng được và không làm máy nào phải kéo lại cả kho. Nên chạy lại ngay sau khi deploy để bắt những
// gì bản cũ còn ghi trong lúc chờ. --delete-old từ chối chạy nếu còn gì chưa chép.
//
// Cần service account key ở .cache/firebase-admin.json (xem push-content.mjs).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { EMPTY, mergeDay } from '../features/progress/merge.js';
import { allKeys, docsFor, stateFromDocs } from '../services/progressShape.js';

const KEY_PATH = path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const BUCKETS = ['vocab', 'star', 'listen', 'dictation', 'exams'];
const FLAT = ['vocabulary', 'answers', 'dictation', 'exams'];

if (!existsSync(KEY_PATH)) {
  console.error(`Thiếu service account key: ${path.relative(process.cwd(), KEY_PATH)}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(KEY_PATH, 'utf8'))) });
const store = getFirestore();

/** Doc theo buổi (dạng cũ) → kho phẳng. Mốc từng mục lấy từ mốc cả buổi. */
function fromLegacyDays(dayDocs) {
  let state = { ...EMPTY, updatedAt: '' };
  for (const day of dayDocs) {
    const at = {};
    for (const b of BUCKETS) for (const id of Object.keys(day[b] || {})) at[`${b}/${id}`] = day.updatedAt || '';
    state = mergeDay(state, { ...EMPTY, ...day, at });
  }
  return state;
}

const same = (existing, target) => existing && existing.syncedAt && Object.entries(target).every(([k, v]) => JSON.stringify(existing[k]) === JSON.stringify(v));

const writes = [];
const stale = []; // doc phẳng còn trường cũ (day, set)
let users = 0;
let legacyDocs = 0;

for (const userRef of await store.collection('progress').listDocuments()) {
  users += 1;
  const uid = userRef.id;
  const dayDocs = (await userRef.collection('days').get()).docs;
  legacyDocs += dayDocs.length;

  const existing = {};
  const rows = {};
  for (const name of FLAT) {
    const snap = await userRef.collection(name).get();
    existing[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    rows[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    for (const d of snap.docs) if ('day' in d.data() || 'set' in d.data()) stale.push(d.ref);
  }

  const merged = mergeDay(fromLegacyDays(dayDocs.map((d) => d.data())), stateFromDocs(rows));
  for (const { collection, id, data } of docsFor(merged, allKeys(merged))) {
    if (same(existing[collection]?.[id], data)) continue;
    writes.push({ ref: userRef.collection(collection).doc(id), data, uid, collection });
  }
}

console.log(`${users} người, ${legacyDocs} doc theo buổi (dạng cũ)`);

if (deleteOld) {
  if (writes.length) {
    console.error(`✖ còn ${writes.length} doc chưa chép sang dạng mới — chạy bước chép trước.`);
    process.exit(1);
  }
  let n = 0;
  for (const userRef of await store.collection('progress').listDocuments()) {
    for (const d of (await userRef.collection('days').get()).docs) { n += 1; if (!dry) await d.ref.delete(); }
  }
  for (const ref of stale) if (!dry) await ref.update({ day: FieldValue.delete(), set: FieldValue.delete() });
  console.log(`${dry ? '(dry) ' : ''}✓ đã xoá ${n} doc theo buổi, gỡ trường cũ khỏi ${stale.length} doc phẳng`);
} else {
  const by = writes.reduce((acc, w) => ({ ...acc, [w.collection]: (acc[w.collection] || 0) + 1 }), {});
  console.log(`cần ghi: ${JSON.stringify(by)} (${writes.length} doc)`);
  if (!dry) {
    const writer = store.bulkWriter();
    for (const w of writes) writer.set(w.ref, { ...w.data, syncedAt: FieldValue.serverTimestamp() }, { merge: true });
    await writer.close();
  }
  console.log(dry ? '(--dry: chưa ghi gì)' : `✓ đã ghi ${writes.length} doc`);
}
