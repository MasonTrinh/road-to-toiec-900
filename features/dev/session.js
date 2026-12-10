// Phiên Dev zone phía server: đọc cookie, đối chiếu với DEV_ZONE_PASSWORD.
import { cookies } from 'next/headers';
import { DEV_COOKIE, verifyToken } from './token';

export const devPassword = () => process.env.DEV_ZONE_PASSWORD || '';

/** Request này đã đăng nhập Dev zone chưa. Chưa cấu hình mật khẩu thì luôn là chưa. */
export async function isDevAuthorized() {
  const secret = devPassword();
  if (!secret) return false;
  return verifyToken(secret, (await cookies()).get(DEV_COOKIE)?.value);
}
