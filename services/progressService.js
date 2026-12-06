'use client';

// Tiến độ học trên Firestore: `progress/{uid}/days/{slug}`, mỗi người một bản
// cho mỗi buổi. Chỉ đọc/ghi thô — luật gộp hai bản nằm ở features/progress/merge.js.
//
// Các hàm ném lỗi lên để bên gọi quyết định: hook thì bỏ qua và giữ bản ở máy,
// còn việc gộp tài khoản thì phải biết là đọc hỏng để khỏi ghi đè lên bản cloud.

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

/** Bản tiến độ của một buổi, hoặc null nếu chưa có / chưa cấu hình Firebase. */
export async function getDayProgress(uid, slug) {
  const store = db();
  if (!store || !uid) return null;
  const snap = await getDoc(doc(store, ...paths.progressDay(uid, slug)));
  return snap.exists() ? snap.data() : null;
}

/** Ghi đè cả bản tiến độ của một buổi. */
export async function saveDayProgress(uid, slug, data) {
  const store = db();
  if (!store || !uid) return false;
  await setDoc(doc(store, ...paths.progressDay(uid, slug)), data);
  return true;
}
