'use client';

// Chỉ mục từ vựng theo Phase: `meta/vocabulary-{phase}` chứa mọi từ của mười buổi trong Phase
// đó (ít trường hơn nội dung đầy đủ). Game xuyên buổi cần cả trăm từ mà không thể tải
// nội dung từng buổi — một Phase là MỘT lần đọc. Sinh bởi scripts/push-content.mjs.

import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

const cache = new Map();

/** Các từ của một Phase: [{ id, day, no, word, pos, ipa, meaningVi, voice, group }]. */
export function getVocabularyIndex(phase) {
  if (!cache.has(phase)) {
    const request = (async () => {
      const store = db();
      if (!store) return [];
      const snap = await getDoc(doc(store, ...paths.vocabularyIndex(phase)));
      return snap.exists() ? snap.data().words || [] : [];
    })().catch((e) => {
      cache.delete(phase); // lỗi thì lần sau thử lại
      throw e;
    });
    cache.set(phase, request);
  }
  return cache.get(phase);
}

let phases = null;

/** Bảng "từ nào thuộc Phase nào": { [wordId]: phase } — để biết phải tải chỉ mục Phase nào cho một tập từ. */
export function getVocabularyPhases() {
  if (!phases) {
    phases = (async () => {
      const store = db();
      if (!store) return {};
      const snap = await getDoc(doc(store, ...paths.vocabularyPhases()));
      return snap.exists() ? snap.data().phases || {} : {};
    })().catch((e) => {
      phases = null;
      throw e;
    });
  }
  return phases;
}
