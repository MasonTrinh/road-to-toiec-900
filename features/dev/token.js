// Đăng nhập Dev zone: mật khẩu nằm ở biến môi trường DEV_ZONE_PASSWORD, phiên là một
// cookie ký bằng HMAC, nhớ 30 ngày để khỏi nhập lại. Cookie httpOnly chứ không phải
// localStorage: server phải tự xác thực được người gọi API ghi theme, mà một cờ ở
// localStorage thì ai cũng tự đặt được — còn cookie này chỉ server mới ký ra. Không React, không Next — chỉ node:crypto, nên test được thẳng.
//
// Khoá ký chính là mật khẩu: đổi mật khẩu là mọi phiên cũ hết hiệu lực. Token chứa giờ
// hết hạn, nên cookie lộ ra cũng chỉ dùng được tới lúc đó.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const DEV_COOKIE = 'toeic900-dev';
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const digest = (value) => createHash('sha256').update(String(value)).digest();
const sign = (secret, exp) => createHmac('sha256', secret).update(`dev-zone:${exp}`).digest('hex');

// So sánh thời gian không đổi: băm trước để hai bên luôn dài bằng nhau.
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

/** Đúng mật khẩu không. Chưa cấu hình mật khẩu thì KHÔNG BAO GIỜ đúng (đóng cửa). */
export function passwordMatches(secret, given) {
  return Boolean(secret) && typeof given === 'string' && given.length > 0 && same(secret, given);
}

export function issueToken(secret, now = Date.now()) {
  const exp = Math.floor(now / 1000) + SESSION_SECONDS;
  return `${exp}.${sign(secret, exp)}`;
}

export function verifyToken(secret, token, now = Date.now()) {
  if (!secret || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!/^\d{1,12}$/.test(exp || '') || !sig) return false;
  if (Number(exp) * 1000 < now) return false;
  return same(sig, sign(secret, exp));
}
