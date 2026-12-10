'use client';

// Ai đang học — một chỗ duy nhất cho cả app.
//
// Provider chứ không để mỗi màn tự lo: ai đang học là chuyện của cả app. Việc đồng bộ tiến độ
// khi đăng nhập nằm ở features/progress/ProgressProvider, phản ứng theo uid ở đây.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isConfigured } from '@/services/firebase';
import { signInWithGoogle, signOutUser, watchUser } from '@/services/authService';
import { clearLocal } from '@/features/progress/localStore';
import { isCancelled, messageFor } from './authErrors';

const AuthContext = createContext(null);

/**
 * Tên và ảnh của người đăng nhập.
 *
 * Phải đọc từ `providerData`, KHÔNG phải từ `user.displayName`: app đăng nhập
 * bằng `linkWithPopup` lên phiên ẩn danh, mà Firebase không tự chép hồ sơ Google
 * lên cấp tài khoản. Nhìn `user.displayName` sẽ thấy null và tưởng Google không
 * trả tên về — thực ra tên nằm ở providerData[0].
 */
function profileOf(user) {
  if (!user || user.isAnonymous) return { name: null, photo: null, email: null };
  const google = user.providerData?.find((p) => p.displayName || p.email) || {};
  return {
    name: user.displayName || google.displayName || null,
    photo: user.photoURL || google.photoURL || null,
    email: user.email || google.email || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!isConfigured);
  const [busy, setBusy] = useState(null); // 'in' | 'out'
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isConfigured) return undefined;
    return watchUser((u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  const signIn = useCallback(async () => {
    setBusy('in');
    setError(null);
    try {
      // Tiến độ của khách (chỉ ở máy) được ProgressProvider đưa lên tài khoản ngay khi uid đổi —
      // dù uid giữ nguyên ('linked') hay đổi sang tài khoản cũ ('switched').
      await signInWithGoogle();
    } catch (e) {
      if (!isCancelled(e)) setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    setBusy('out');
    setError(null);
    try {
      // Xóa trước rồi mới đăng xuất: phiên ẩn danh mới dựng lên ngay sau đó
      // không được thừa hưởng tiến độ của tài khoản vừa thoát.
      clearLocal();
      await signOutUser();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }, []);

  const profile = profileOf(user);

  const value = {
    user,
    uid: user?.uid || null,
    anonymous: !user || user.isAnonymous,
    ...profile,
    ready,
    busy,
    error,
    cloud: isConfigured,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
