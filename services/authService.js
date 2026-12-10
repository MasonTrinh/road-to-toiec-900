'use client';

// Đăng nhập — chỗ duy nhất của app nói chuyện với Firebase Auth.

import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signInWithCredential,
  linkWithPopup,
  signOut,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth } from './firebase';

/**
 * Lấy lại ID token ngay sau khi đăng nhập. Firestore rules đòi claim `email` (khách không
 * có), mà token cũ của phiên ẩn danh chưa có nó — ghi tiến độ lên ngay sẽ bị từ chối.
 */
async function refreshClaims(user) {
  try {
    await user.getIdToken(true);
  } catch (e) {
    console.warn('[auth] không làm mới được token:', e.message);
  }
}

/**
 * Theo dõi người dùng hiện tại.
 *
 * Chưa ai đăng nhập thì tự đăng nhập ẩn danh — vào app là học được ngay, không
 * bắt tạo tài khoản. Tài khoản ẩn danh gắn với ĐÚNG trình duyệt này, nên muốn
 * học chung một tiến độ trên nhiều máy thì phải nâng cấp lên Google.
 *
 * Trả về hàm hủy theo dõi. Gọi `cb(null)` khi chưa cấu hình Firebase.
 */
export function watchUser(cb) {
  const a = auth();
  if (!a) {
    cb(null);
    return () => {};
  }

  return onAuthStateChanged(a, (user) => {
    if (user) return cb(user);
    // Chưa có ai: tạo phiên ẩn danh. Thành công thì onAuthStateChanged tự bắn
    // lại lần nữa với user mới, nên ở đây không cần gọi cb.
    signInAnonymously(a).catch((e) => {
      console.warn('[firebase] đăng nhập ẩn danh lỗi:', e.message);
      cb(null);
    });
  });
}

/**
 * Đăng nhập Google. Hai đường đi, khác nhau ở chỗ uid có đổi hay không:
 *
 *   'linked'   đang ẩn danh và tài khoản Google này CHƯA từng dùng app
 *              → nâng cấp phiên ẩn danh tại chỗ, uid GIỮ NGUYÊN.
 *              progress/<uid> vẫn là doc cũ, không phải chuyển gì cả.
 *
 *   'switched' tài khoản Google này đã có uid riêng từ trước (máy khác, hoặc
 *              lần đăng nhập trước) → Firebase từ chối link và bắt đăng nhập
 *              thẳng. uid ĐỔI, nên tiến độ đang có ở máy phải được gộp sang
 *              tài khoản đó — xem mergeLocalIntoAccount trong features/progress/accountMerge.
 *
 * Bên gọi phải xử lý 'switched', nếu không là mất tiến độ đang học.
 */
export async function signInWithGoogle() {
  const a = auth();
  if (!a) throw new Error('Firebase is not configured');

  const provider = new GoogleAuthProvider();
  const anon = a.currentUser?.isAnonymous ? a.currentUser : null;

  if (anon) {
    try {
      const cred = await linkWithPopup(anon, provider);
      await refreshClaims(cred.user);
      return { uid: cred.user.uid, kind: 'linked' };
    } catch (e) {
      const taken = e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use';
      if (!taken) throw e;

      // Tài khoản Google đã tồn tại. Lấy credential ra từ chính lỗi đó rồi
      // đăng nhập thẳng — không cần bật popup lần hai.
      const credential = GoogleAuthProvider.credentialFromError(e);
      if (!credential) throw e;
      const cred = await signInWithCredential(a, credential);
      await refreshClaims(cred.user);
      return { uid: cred.user.uid, kind: 'switched' };
    }
  }

  const cred = await signInWithPopup(a, provider);
  await refreshClaims(cred.user);
  return { uid: cred.user.uid, kind: 'switched' };
}

/** Đăng xuất. watchUser sẽ tự dựng lại một phiên ẩn danh mới ngay sau đó. */
export async function signOutUser() {
  const a = auth();
  if (a) await signOut(a);
}
