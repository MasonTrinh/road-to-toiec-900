// ĐỘNG CƠ ĐỒNG BỘ tiến độ — thuần logic, không React, không Firebase: nhận hàm `pull` / `push`
// từ bên ngoài, nên test được bằng một "cloud" giả trong bộ nhớ (scripts/test-progress-engine.mjs).
//
// Mô hình: kho tiến độ Ở MÁY (localStorage) là nguồn để render; cloud là nơi chia sẻ giữa các máy.
//   - Mỗi lần sửa ghi `at` (mốc riêng của mục) và đánh dấu "dirty" (chưa lên cloud).
//   - flush: ghi những mục dirty lên cloud (debounce bên ngoài).
//   - sync (khi đăng nhập / mở app): kéo phần cloud MỚI HƠN con trỏ `cursor` (server time), gộp vào kho
//     ở máy, rồi ghi phần ở máy mới hơn. Lần đầu của một tài khoản trên máy này (chưa có cursor) thì kéo
//     hết và đẩy hết — đó là lúc tiến độ của khách được chuyển lên tài khoản.

import { EMPTY, keyOf, mergeDay } from './merge.js';
import { allKeys, planPush } from '../../services/progressShape.js';

export const EMPTY_META = { owner: null, cursor: null, dirty: {} };

/** Sửa một mục: trả về kho mới, đã ghi mốc `at`. */
export function setEntry(state, bucket, id, value, now = new Date().toISOString()) {
  return {
    ...state,
    [bucket]: { ...state[bucket], [id]: value },
    at: { ...state.at, [keyOf(bucket, id)]: now },
    updatedAt: now,
  };
}

/** Đánh dấu một mục chưa lên cloud. */
export const markDirty = (meta, bucket, id) => ({ ...meta, dirty: { ...meta.dirty, [keyOf(bucket, id)]: true } });

/**
 * Ghi các mục dirty lên cloud. `push(state, keys)` ném lỗi thì giữ nguyên dirty để lần sau thử lại.
 * @returns {{ meta, error? }}
 */
export async function flush({ state, meta, push }) {
  const keys = Object.keys(meta.dirty);
  if (!keys.length) return { meta };
  try {
    await push(state, keys);
  } catch (error) {
    return { meta, error };
  }
  const dirty = { ...meta.dirty };
  for (const k of keys) delete dirty[k];
  return { meta: { ...meta, dirty } };
}

/**
 * Đồng bộ với tài khoản `uid`. `pull(cursor)` → `{ state, cursor }` (cursor null = kéo hết).
 * @returns {{ state, meta, error? }}
 */
export async function sync({ uid, state, meta, pull, push }) {
  const fresh = meta.owner !== uid || !meta.cursor;
  const base = fresh ? { ...EMPTY_META, owner: uid } : meta;

  let pulled;
  try {
    pulled = await pull(fresh ? null : meta.cursor);
  } catch (error) {
    return { state, meta, error }; // đọc hỏng thì đừng ghi đè lên cloud
  }

  const merged = mergeDay(state, pulled.state || EMPTY);
  const candidates = fresh ? allKeys(merged) : Object.keys(base.dirty);
  const keys = planPush(merged, pulled.state || EMPTY, candidates);

  let error;
  if (keys.length) {
    try {
      await push(merged, keys);
    } catch (e) {
      error = e;
    }
  }
  // Ghi lỗi thì giữ các mục đó là dirty; con trỏ vẫn tiến vì phần đã kéo thì đã gộp rồi.
  const dirty = error ? Object.fromEntries(keys.map((k) => [k, true])) : {};
  return { state: merged, meta: { owner: uid, cursor: pulled.cursor || base.cursor, dirty }, error };
}
