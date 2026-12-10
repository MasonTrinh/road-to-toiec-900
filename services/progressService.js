'use client';

// Tiến độ học trên Firestore. Hình dạng doc nằm ở services/progressShape.js: mỗi từ / câu / bài chép /
// lượt thi là một doc riêng dưới progress/{uid}/…, khoá theo id item. Luật gộp ở features/progress/merge.js,
// luồng đồng bộ ở features/progress/engine.js — file này chỉ đọc/ghi thô.

import { Timestamp, collection, doc, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';
import { COLLECTIONS, docsFor, stateFromDocs } from './progressShape';

const BATCH = 400; // trần của Firestore là 500 thao tác mỗi lô
const PATH_OF = {
  vocabulary: paths.progressVocabulary,
  answers: paths.progressAnswers,
  dictation: paths.progressDictation,
  exams: paths.progressExams,
};

// Con trỏ đồng bộ lưu thành chuỗi "giây.nano" để không mất độ chính xác của Timestamp.
const encode = (ts) => `${ts.seconds}.${String(ts.nanoseconds).padStart(9, '0')}`;
const decode = (cursor) => {
  const [seconds, nanos] = cursor.split('.');
  return new Timestamp(Number(seconds), Number(nanos));
};

/**
 * Kéo các doc tiến độ MỚI hơn `cursor` (giờ server lúc ghi). Cursor null thì kéo hết.
 * @returns {{ state, cursor }} kho tiến độ (từng phần) và con trỏ mới
 */
export async function pullProgress(uid, cursor) {
  const store = db();
  if (!store || !uid) return { state: stateFromDocs(), cursor };

  let max = cursor ? decode(cursor) : null;
  const rows = {};
  await Promise.all(
    COLLECTIONS.map(async (name) => {
      const col = collection(store, ...PATH_OF[name](uid));
      const snap = await getDocs(cursor ? query(col, where('syncedAt', '>', decode(cursor))) : col);
      rows[name] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.syncedAt;
        if (ts && (!max || ts.seconds > max.seconds || (ts.seconds === max.seconds && ts.nanoseconds > max.nanoseconds))) max = ts;
        return { id: d.id, ...data };
      });
    }),
  );
  return { state: stateFromDocs(rows), cursor: max ? encode(max) : cursor };
}

/** Ghi các mục đã sửa (theo khoá "bucket/id") lên Firestore, kèm giờ server để máy khác chỉ kéo phần mới. */
export async function pushProgress(uid, state, keys) {
  const store = db();
  if (!store || !uid) return false;
  const writes = docsFor(state, keys);
  for (let i = 0; i < writes.length; i += BATCH) {
    const batch = writeBatch(store);
    for (const { collection: name, id, data } of writes.slice(i, i + BATCH)) {
      batch.set(doc(store, ...PATH_OF[name](uid), id), { ...data, syncedAt: serverTimestamp() }, { merge: true });
    }
    await batch.commit();
  }
  return true;
}
