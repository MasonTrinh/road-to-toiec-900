'use client';

// Đọc nội dung (bài học và đề thi) từ Firestore. Trả về dữ liệu THÔ — lắp ráp
// thành bài học, lọc đề hợp lệ là việc của features/, không phải của đây.
//
// Nội dung CHỈ có ở Firestore: không bundle trong app, không nằm trong git, vì
// bundle sẽ phơi đáp án, lời thoại và đề cho bất kỳ ai tải JS về. Chưa cấu hình
// Firebase hoặc mất mạng thì các hàm dưới trả về rỗng.

import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

/** Slug các buổi, theo `meta/days`. */
export async function listDaySlugs() {
  const store = db();
  if (!store) return [];
  try {
    const snap = await getDoc(doc(store, ...paths.dayList()));
    return snap.exists() ? [...new Set(snap.data().days || [])] : [];
  } catch (e) {
    console.warn('[content] không đọc được danh sách buổi từ Firestore:', e.message);
    return [];
  }
}

/**
 * Các tài liệu thô của một buổi: `{ day, <collection>: data, … }`, hoặc null nếu
 * không có. Chỉ nhận những collection nằm trong \`allowed\`.
 */
export async function fetchDayFiles(slug, allowed) {
  const store = db();
  if (!store) return null;
  try {
    const daySnap = await getDoc(doc(store, ...paths.day(slug)));
    if (!daySnap.exists()) return null;
    const files = { day: daySnap.data() };
    const colSnap = await getDocs(collection(store, ...paths.dayCollections(slug)));
    colSnap.forEach((d) => {
      if (allowed.includes(d.id)) files[d.id] = d.data();
    });
    return files;
  } catch (e) {
    console.warn(`[content] không đọc được ${slug} từ Firestore:`, e.message);
    return null;
  }
}

/** Siêu dữ liệu của mọi buổi (không kèm nội dung) — đủ để dựng cây điều hướng. */
export async function listDayMeta() {
  const store = db();
  if (!store) return [];
  try {
    const snap = await getDocs(collection(store, ...paths.days()));
    return snap.docs.map((d) => d.data());
  } catch (e) {
    console.warn('[content] không đọc được danh sách buổi rút gọn:', e.message);
    return [];
  }
}

/** Mọi tài liệu đề thi thô. Ném lỗi nếu đọc hỏng, để bên gọi tự quyết. */
export async function fetchExamDocs() {
  const store = db();
  if (!store) return [];
  const snap = await getDocs(collection(store, ...paths.exams()));
  return snap.docs.map((d) => d.data());
}
