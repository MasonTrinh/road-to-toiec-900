'use client';

// Khởi tạo Firebase phía client.
//
// Config này là PUBLIC, để lộ không sao — bảo mật nằm ở Firestore security rules
// chứ không nằm ở apiKey. Xem firestore.rules.
//
// Chưa cấu hình Firebase thì app vẫn mở được: tiến độ ở localStorage, còn nội dung
// bài học và đề thi (chỉ có trên Firestore) sẽ trống.
//
// File này CHỈ khởi tạo client. Mọi nghiệp vụ gọi Firestore/Auth nằm ở các
// *Service cùng thư mục — ngoài services/ không ai được import 'firebase/*'.

import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isConfigured = Boolean(config.apiKey && config.projectId);

let app;
let dbInstance;

function ensureApp() {
  if (!isConfigured) return null;
  if (!app) app = getApps()[0] || initializeApp(config);
  return app;
}

export function db() {
  if (!ensureApp()) return null;
  if (!dbInstance) dbInstance = getFirestore(app);
  return dbInstance;
}

export function auth() {
  if (!ensureApp()) return null;
  return getAuth(app);
}
