'use client';

// Ai đang học, gọn trên thanh trên cùng: avatar, tên, và nút đăng nhập/đăng xuất.
//
// Ẩn danh không phải là "chưa đăng nhập" — nó vẫn học và vẫn lưu bình thường,
// chỉ là gắn với đúng trình duyệt này. Câu giải thích đầy đủ nằm ở `title` (di
// chuột vào là thấy) vì thanh trên cùng không đủ chỗ cho một đoạn văn.

import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { useAuth } from './AuthProvider';

function Mark({ children, on }) {
  return (
    <span className={`account-mark${on ? ' is-on' : ''}`} aria-hidden="true">
      {children}
    </span>
  );
}

export function AccountMenu() {
  const t = useTranslation();
  // name/photo/email lấy từ hồ sơ Google do AuthProvider dựng sẵn — KHÔNG đọc
  // user.displayName / user.photoURL: tài khoản nâng cấp từ phiên ẩn danh để trống hai
  // trường đó, hồ sơ thật nằm ở providerData.
  const { cloud, ready, anonymous, busy, error, name, photo, email, signIn, signOut } = useAuth();

  if (!cloud) {
    return (
      <div className="account-menu" title={t('Cloud sync is unavailable. Your progress is saved in this browser.')}>
        <Mark>⌂</Mark>
        <span className="account-name">{t('Saved on this device')}</span>
      </div>
    );
  }

  // Chưa biết ai đang đăng nhập: giữ đúng khung, đừng đổi bề ngang khi tên thật hiện ra.
  if (!ready) {
    return (
      <div className="account-menu" role="status" aria-busy="true">
        <span className="visually-hidden">{t('Checking your account')}</span>
        <Skeleton width={30} height={30} radius="var(--radius-full)" style={{ flex: 'none' }} />
        <Skeleton width={110} height={14} className="account-name" />
      </div>
    );
  }

  const label = busy === 'merge' ? 'Merging progress…' : busy === 'in' ? 'Opening Google…' : null;
  const who = name || email;

  return (
    <div className="account-menu">
      <div
        className="account-who"
        title={anonymous
          ? t('Your progress is saved in this browser. Sign in with Google to continue on another device. Your existing progress will carry over.')
          : t('Your progress syncs to your account across devices.')}
      >
        {anonymous ? (
          <Mark>?</Mark>
        ) : photo ? (
          <img className="account-avatar" src={photo} alt="" referrerPolicy="no-referrer" />
        ) : (
          <Mark on>{(who || '?').charAt(0).toUpperCase()}</Mark>
        )}
        <span className="account-name">{anonymous ? t('Studying as a guest') : t('Hello, {0}', [who])}</span>
      </div>

      {anonymous ? (
        <Button variant="primary" size="sm" onClick={signIn} disabled={Boolean(busy)}>
          {t(label || 'Sign in with Google')}
        </Button>
      ) : (
        <Button variant="quiet" size="sm" onClick={signOut} disabled={Boolean(busy)}>
          {busy === 'out' ? t('Signing out…') : t('Sign out')}
        </Button>
      )}

      {error && <Notice className="account-error">{t(error)}</Notice>}
    </div>
  );
}
