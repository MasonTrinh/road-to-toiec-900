'use client';

// Tiến độ học trên Firestore. Hình dạng doc nằm ở services/progressShape.js:
// mỗi từ / câu trả lời / lượt thi là một doc riêng dưới progress/{uid}/…, nên hỏi
// xuyên buổi được. Luật gộp hai bản nằm ở features/progress/merge.js.
//
// Các hàm ném lỗi lên để bên gọi quyết định: hook thì bỏ qua và giữ bản ở máy,
// còn việc gộp tài khoản thì phải biết là đọc hỏng để khỏi ghi đè lên bản cloud.

import { collection, doc, getDoc, getDocs, query, setDoc, where, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';
import { assembleDay, diffDay, isEmptyDiff } from './progressShape';

const BATCH = 400; // trần của Firestore là 500 thao tác mỗi lô

const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

/** Bản tiến độ của một buổi, hoặc null nếu chưa có / chưa cấu hình Firebase. */
export async function getDayProgress(uid, slug) {
  const store = db();
  if (!store || !uid) return null;
  const byDay = (path) => getDocs(query(collection(store, ...path), where('day', '==', slug)));
  const [vocabulary, answers, exams, dayDoc] = await Promise.all([
    byDay(paths.progressVocabulary(uid)),
    byDay(paths.progressAnswers(uid)),
    byDay(paths.progressExams(uid)),
    getDoc(doc(store, ...paths.progressDay(uid, slug))),
  ]);
  return assembleDay({
    vocabulary: rows(vocabulary),
    answers: rows(answers),
    exams: rows(exams),
    dayDoc: dayDoc.exists() ? dayDoc.data() : null,
  });
}

/**
 * Đưa Firestore từ `prev` (bản cloud đang có) lên `next`. Chỉ ghi phần KHÁC NHAU,
 * nên bấm một sao là một doc. Không có `prev` thì ghi toàn bộ.
 */
export async function saveDayProgress(uid, slug, next, prev = {}) {
  const store = db();
  if (!store || !uid) return false;
  const diff = diffDay(slug, next, prev);
  if (isEmptyDiff(diff)) return true;

  const ops = [
    ...Object.entries(diff.vocabulary).map(([id, data]) => [paths.progressVocabularyItem(uid, id), data]),
    ...Object.entries(diff.answers).map(([id, data]) => [paths.progressAnswer(uid, id), data]),
    ...Object.entries(diff.exams).map(([id, data]) => [paths.progressExam(uid, id), data]),
    ...(diff.day ? [[paths.progressDay(uid, slug), diff.day]] : []),
  ];
  for (let i = 0; i < ops.length; i += BATCH) {
    const batch = writeBatch(store);
    for (const [path, data] of ops.slice(i, i + BATCH)) batch.set(doc(store, ...path), data, { merge: true });
    await batch.commit();
  }
  return true;
}

/** Sửa riêng MỘT từ (sao / trạng thái nhớ) mà không cần đọc cả buổi — dùng cho màn xuyên buổi. */
export async function saveVocabularyFields(uid, slug, id, fields) {
  const store = db();
  if (!store || !uid) return false;
  await setDoc(
    doc(store, ...paths.progressVocabularyItem(uid, id)),
    { day: slug, ...fields, updatedAt: new Date().toISOString() },
    { merge: true },
  );
  return true;
}

/**
 * Các từ theo điều kiện, xuyên mọi buổi, trong MỘT truy vấn.
 *   field 'star'   value true       → từ có sao
 *   field 'status' value 'unknown'  → từ cần ôn
 * Trả về [{ id, day, star?, status?, updatedAt }].
 */
export async function listVocabularyWhere(uid, field, value) {
  const store = db();
  if (!store || !uid) return [];
  return rows(await getDocs(query(collection(store, ...paths.progressVocabulary(uid)), where(field, '==', value))));
}
