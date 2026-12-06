'use client';

// Đẩy tiến độ đang có ở máy vào một tài khoản.
//
// Tách khỏi useProgress.js vì features/auth cũng gọi, mà useProgress lại đi
// ngược lại đọc useAuth — để chung một file là import vòng.

import { getDayProgress, saveDayProgress } from '@/services/progressService';
import { isConfigured } from '@/services/firebase';
import { EMPTY, mergeDay } from './merge';
import { readAll, writeAll, writeOwner } from './localStore';

/**
 * Gộp toàn bộ tiến độ đang có ở máy vào tài khoản `uid`, cộng với những gì tài
 * khoản đó đã có sẵn trên Firestore.
 *
 * Gọi mỗi lần đăng nhập Google. Khách chỉ lưu tiến độ ở localStorage (Firestore không
 * có gì của họ, và rules cũng không cho đọc doc của uid ẩn danh), nên nguồn để gộp luôn
 * là bản localStorage — dù uid giữ nguyên ('linked') hay đổi sang tài khoản cũ ('switched').
 */
export async function mergeLocalIntoAccount(uid) {
  const all = readAll();
  const slugs = Object.keys(all);
  if (!isConfigured || !uid || !slugs.length) {
    writeOwner(uid);
    return { days: 0 };
  }

  let done = 0;
  for (const slug of slugs) {
    const local = { ...EMPTY, ...all[slug] };

    let remote = EMPTY;
    try {
      const data = await getDayProgress(uid, slug);
      if (data) remote = { ...EMPTY, ...data };
    } catch (e) {
      console.warn(`[progress] không đọc được progress/${uid}/days/${slug}:`, e.message);
      continue; // đọc hỏng thì bỏ qua buổi này, đừng ghi đè lên bản trên cloud
    }

    const merged = mergeDay(local, remote);
    all[slug] = merged;
    try {
      await saveDayProgress(uid, slug, merged, remote);
      done += 1;
    } catch (e) {
      console.warn(`[progress] không ghi được progress/${uid}/days/${slug}:`, e.message);
    }
  }

  writeAll(all);
  writeOwner(uid);
  return { days: done };
}
