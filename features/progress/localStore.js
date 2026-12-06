'use client';

// Kho tiến độ Ở MÁY (localStorage). Không đụng tới mạng.
//
// MỘT kho phẳng cho cả người học (khoá theo id item, không theo buổi) — xem merge.js. Kèm `meta`
// của đồng bộ (tài khoản nào, con trỏ cloud, mục nào chưa lên) — xem engine.js.
//
// Bản ở máy có ghi thêm CHỦ SỞ HỮU (uid). Không có nó thì hai tài khoản Google
// dùng chung một trình duyệt sẽ nuốt tiến độ của nhau.

import { EMPTY, mergeDay } from './merge';
import { EMPTY_META } from './engine';

export const KEY = 'toeic900:progress';
export const META_KEY = 'toeic900:sync';
export const OWNER_KEY = 'toeic900:owner';
const LEGACY_KEY = 'toeic900'; // bản cũ: { "day-1": {...}, "day-2": {...} } — một kho cho mỗi buổi

const read = (key) => {
  try {
    return JSON.parse(window.localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

/** Gộp kho cũ theo từng buổi thành một kho phẳng. Mốc của từng mục lấy từ mốc cả buổi cũ. */
function fromLegacy(all) {
  let state = { ...EMPTY, updatedAt: '' };
  for (const day of Object.values(all || {})) {
    const at = {};
    for (const bucket of ['vocab', 'star', 'listen', 'dictation', 'exams']) {
      for (const id of Object.keys(day[bucket] || {})) at[`${bucket}/${id}`] = day.updatedAt || '';
    }
    state = mergeDay(state, { ...EMPTY, ...day, at });
  }
  return state;
}

export function readProgress() {
  if (typeof window === 'undefined') return { ...EMPTY, updatedAt: '' };
  const current = read(KEY);
  if (current) return { ...EMPTY, ...current };
  const legacy = read(LEGACY_KEY);
  if (legacy && typeof legacy === 'object') {
    const state = fromLegacy(legacy);
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  }
  return { ...EMPTY, updatedAt: '' };
}

export function writeProgress(state) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function readMeta() {
  if (typeof window === 'undefined') return { ...EMPTY_META };
  return { ...EMPTY_META, ...(read(META_KEY) || {}) };
}

export function writeMeta(meta) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

export function readOwner() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(OWNER_KEY);
}

export function writeOwner(uid) {
  if (typeof window === 'undefined') return;
  if (uid) window.localStorage.setItem(OWNER_KEY, uid);
  else window.localStorage.removeItem(OWNER_KEY);
}

export function clearLocal() {
  if (typeof window === 'undefined') return;
  for (const key of [KEY, META_KEY, OWNER_KEY, LEGACY_KEY]) window.localStorage.removeItem(key);
}
