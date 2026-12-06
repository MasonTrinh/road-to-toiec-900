'use client';

// Một doc cho mỗi người học: `customer/{uid}`. Gom chung hai thứ:
//
//   · hồ sơ công khai để xếp hạng — name, photo, score, updatedAt
//   · tuỳ chọn riêng — lastPhase (Phase đang học), locale, palette
//
// Hai nhóm này nằm CHUNG một doc nên mọi lần ghi đều là merge — ghi đè cả doc sẽ
// xoá mất nhóm kia. Tiến độ học thô thì vẫn ở `progress/{uid}`, không nằm đây.
//
// Vì sao điểm xếp hạng không tính thẳng từ `progress`:
//
//   1. TÊN không nằm trong Firestore mà nằm ở Firebase Auth, và client không
//      liệt kê được user của Auth — chỉ Admin SDK làm được. Muốn có tên thì mỗi
//      người phải tự ghi tên mình vào Firestore, tức là đúng doc này.
//   2. Client KHÔNG liệt kê nổi ai đang có tài khoản: doc `progress/<uid>` chỉ
//      là vỏ chứa subcollection, truy vấn thường trả về rỗng.
//   3. Mở `progress` cho đọc chéo là phơi cả tiến độ thô, và mỗi lần mở trang
//      chủ phải đọc mọi doc của mọi người.

import { collection, deleteField, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { paths } from './paths';

/** Doc của một người học, hoặc null nếu chưa có / chưa cấu hình Firebase. */
export async function getCustomer(uid) {
  const store = db();
  if (!store || !uid) return null;
  const snap = await getDoc(doc(store, ...paths.customer(uid)));
  return snap.exists() ? snap.data() : null;
}

/**
 * Ghi MỘT PHẦN doc của chính mình (merge). Ném lỗi lên để bên gọi quyết định —
 * tuỳ chọn ghi hỏng thì cứ giữ bản ở máy, không được làm hỏng việc học.
 */
export async function saveCustomer(uid, patch) {
  const store = db();
  if (!store || !uid) return false;
  await setDoc(doc(store, ...paths.customer(uid)), patch, { merge: true });
  return true;
}

/**
 * Ghi điểm của chính mình lên bảng xếp hạng.
 * Im lặng bỏ qua nếu chưa cấu hình Firebase hoặc chưa đăng nhập thật —
 * bảng xếp hạng hỏng thì không được phép làm hỏng việc học.
 */
export async function publishScore({ uid, name, photo, score }) {
  if (!uid || !name) return false;
  try {
    return await saveCustomer(uid, {
      name: name.slice(0, 60),
      photo: photo || deleteField(),
      score,
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('[customer] không ghi được điểm:', e.message);
    return false;
  }
}

/**
 * Bảng xếp hạng, điểm cao xuống thấp. Doc nào chưa có `score` (chỉ có tuỳ chọn)
 * tự bị bỏ ra khỏi truy vấn orderBy.
 *
 * Trả về `{ rows, error }` chứ không phải mảng trơn. Nuốt lỗi rồi trả mảng rỗng
 * thì màn hình nói "chưa có ai trên bảng" trong khi sự thật là "không đọc được"
 * — hai chuyện khác hẳn nhau, và cái sai kia khiến người ta đi tìm nhầm chỗ.
 * Đây đúng là lỗi đã xảy ra: rules chưa publish, Firestore trả 403, giao diện
 * báo bảng trống.
 */
export async function fetchTopScores(max = 20) {
  const store = db();
  if (!store) return { rows: [], error: null };

  try {
    const snap = await getDocs(query(collection(store, ...paths.customers()), orderBy('score', 'desc'), limit(max)));
    return {
      rows: snap.docs.map((d) => {
        const { name, photo, score } = d.data();
        return { uid: d.id, name, photo, score };
      }),
      error: null,
    };
  } catch (e) {
    console.warn('[customer] không đọc được bảng:', e.message);
    const denied = e.code === 'permission-denied';
    return {
      rows: [],
      error: denied
        ? 'Leaderboard access is not enabled. Publish firestore.rules in Firebase Console.'
        : 'Unable to load the leaderboard. Check your connection.',
    };
  }
}
