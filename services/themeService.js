// Sự kiện (theme) đang chạy — lưu ở Firestore `meta/theme` { event, updatedAt }, đổi ở
// Dev zone. CHỈ chạy trên server (layout, route handler); client nhận kết quả qua
// EventProvider chứ không đọc doc này.
//
// ĐỌC: gọi REST của Firestore bằng apiKey public, qua cache của Next (gắn thẻ `theme`).
// `meta/*` cho ai cũng đọc nên không cần đăng nhập, và không phải khởi tạo Admin SDK
// ở mỗi request. Lỗi hay chưa có doc thì dùng DEFAULT_EVENT — theme hỏng không được
// làm sập cả app.
//
// GHI: Admin SDK, vì rules cấm client ghi `meta/*`. Cần service account trong biến môi
// trường FIREBASE_ADMIN_KEY (JSON, hoặc JSON mã hoá base64); chạy local thì tự lấy
// .cache/firebase-admin.json như các script push-*. Chỉ route /api/dev/theme gọi hàm
// này, và nó đã kiểm tra phiên Dev zone trước.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { revalidateTag } from 'next/cache';
import { DEFAULT_EVENT, isEventId } from '@/shared/lib/event';

const TAG = 'theme';
// Quá hạn thì lấy lại; lúc đổi ở Dev zone ta xoá cache ngay nên không phải chờ hết hạn.
const REVALIDATE_SECONDS = 300;

/** Sự kiện đang chạy: một id trong EVENTS, hoặc null (không có). */
export async function getActiveEvent() {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!project || !key) return DEFAULT_EVENT;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/meta/theme?key=${key}`,
      { next: { tags: [TAG], revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(2500) },
    );
    if (!res.ok) return DEFAULT_EVENT; // 404: chưa ai chọn
    const field = (await res.json()).fields?.event;
    if (!field) return DEFAULT_EVENT;
    const value = field.stringValue ?? null; // nullValue = chủ động chọn "None"
    return isEventId(value) ? value : DEFAULT_EVENT;
  } catch (e) {
    console.warn('[theme] không đọc được meta/theme:', e.message);
    return DEFAULT_EVENT;
  }
}

function adminCredential() {
  const raw = process.env.FIREBASE_ADMIN_KEY;
  if (raw) {
    const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return JSON.parse(text);
  }
  const file = path.join(process.cwd(), '.cache', 'firebase-admin.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  throw new Error('Thiếu FIREBASE_ADMIN_KEY (service account) để ghi theme.');
}

/** Đổi sự kiện đang chạy cho MỌI người dùng. `event` phải qua isEventId trước khi gọi. */
export async function setActiveEvent(event) {
  if (!isEventId(event)) throw new Error('Sự kiện không hợp lệ');

  // Nạp lúc cần: client và layout không bao giờ phải kéo Admin SDK về.
  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!getApps().length) initializeApp({ credential: cert(adminCredential()) });

  await getFirestore().doc('meta/theme').set({ event, updatedAt: new Date().toISOString() });
  revalidateTag(TAG);
}
