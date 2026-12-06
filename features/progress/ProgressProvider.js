'use client';

// Kho tiến độ của người học — MỘT chỗ cho cả app (như AuthProvider).
//
// Vì sao là provider chứ không để mỗi màn tự lo: tiến độ là một kho phẳng khoá theo id item, không
// theo buổi. Trang chủ, màn từ vựng, màn nghe, bảng xếp hạng đều đọc cùng một kho; đồng bộ với cloud
// chạy ĐÚNG MỘT vòng, không chạy đua giữa mười hàng buổi học trên trang chủ.
//
// Hai tầng, cố ý:
//   localStorage  ghi ngay, đọc ngay, chạy được cả khi mất mạng   → là nguồn dùng để render
//   Firestore     đồng bộ nền, để đổi máy vẫn còn tiến độ          → chỉ khi đã đăng nhập Google
// Khách chỉ lưu ở máy; đăng nhập xong mới đẩy toàn bộ lên tài khoản (xem engine.js).

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { pullProgress, pushProgress } from '@/services/progressService';
import { EMPTY_META, flush, markDirty, setEntry, sync } from './engine';
import { clearLocal, readMeta, readOwner, readProgress, writeMeta, writeOwner, writeProgress } from './localStore';
import { EMPTY, mergeDay } from './merge';

const FLUSH_DELAY = 1200; // gộp nhiều thay đổi liên tiếp thành một lần ghi
const RESYNC_AFTER = 5 * 60 * 1000; // quay lại tab sau chừng này thì kéo phần mới của máy khác

const ProgressContext = createContext(null);
const blank = () => ({ ...EMPTY, updatedAt: '' });

export function ProgressProvider({ children }) {
  const { uid, anonymous, cloud, ready: authReady } = useAuth();
  const online = Boolean(cloud && uid && !anonymous);

  // Không đọc localStorage lúc render đầu — server và client phải khớp.
  const [progress, setProgress] = useState(blank);
  const [ready, setReady] = useState(false);
  const [synced, setSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const stateRef = useRef(progress);
  const metaRef = useRef(EMPTY_META);
  const timerRef = useRef(null);
  const lastSyncRef = useRef(0);

  const commit = useCallback((next) => {
    stateRef.current = next;
    setProgress(next);
    writeProgress(next);
  }, []);
  const commitMeta = useCallback((meta) => {
    metaRef.current = meta;
    writeMeta(meta);
  }, []);

  const push = useCallback((state, keys) => pushProgress(uid, state, keys), [uid]);

  const flushNow = useCallback(async () => {
    clearTimeout(timerRef.current);
    if (!online) return;
    const before = metaRef.current.dirty;
    const r = await flush({ state: stateRef.current, meta: metaRef.current, push });
    // Giữ cả những mục vừa sửa trong lúc đang ghi.
    const added = Object.fromEntries(Object.keys(metaRef.current.dirty).filter((k) => !(k in before)).map((k) => [k, true]));
    commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...added } });
    if (r.error) console.warn('[progress] không ghi được lên Firestore:', r.error.message);
  }, [online, push, commitMeta]);

  // Khi đổi người (đăng nhập / đăng xuất / hết phiên): nạp lại kho ở máy rồi đồng bộ với tài khoản.
  useEffect(() => {
    if (!authReady) return undefined;
    clearTimeout(timerRef.current);

    // Bản ở máy của một tài khoản KHÁC thì xoá đi, kẻo rò sang người này. Khách không có chủ.
    if (!anonymous) {
      const owner = readOwner();
      if (owner && owner !== uid) clearLocal();
      writeOwner(uid);
    }
    stateRef.current = readProgress();
    metaRef.current = readMeta();
    setProgress(stateRef.current);
    setReady(true);
    setSynced(false);
    if (!online) return undefined;

    let alive = true;
    const run = async () => {
      setSyncing(true);
      const startDirty = { ...metaRef.current.dirty };
      const r = await sync({
        uid,
        state: stateRef.current,
        meta: metaRef.current,
        pull: (cursor) => pullProgress(uid, cursor),
        push,
      });
      if (!alive) return;
      if (r.error) console.warn('[progress] đồng bộ chưa trọn vẹn:', r.error.message);
      // Trong lúc đồng bộ người học có thể đã sửa tiếp: gộp lại, và giữ các mục mới sửa là dirty.
      commit(mergeDay(stateRef.current, r.state));
      const newlyDirty = Object.fromEntries(Object.keys(metaRef.current.dirty).filter((k) => !(k in startDirty)).map((k) => [k, true]));
      commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...newlyDirty } });
      lastSyncRef.current = Date.now();
      setSyncing(false);
      setSynced(!r.error);
      if (Object.keys(newlyDirty).length) flushNow();
    };
    run();

    // Quay lại tab / có mạng lại: thử ghi phần còn tồn, và kéo phần mới nếu đã lâu.
    const onVisible = () => {
      if (document.visibilityState === 'hidden') { flushNow(); return; }
      if (Date.now() - lastSyncRef.current > RESYNC_AFTER) run();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', flushNow);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', flushNow);
    };
  }, [authReady, uid, anonymous, online, push, commit, commitMeta, flushNow]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  /** Sửa một hoặc nhiều mục cùng lúc: [[bucket, id, value], …]. */
  const update = useCallback(
    (entries) => {
      const now = new Date().toISOString();
      let next = stateRef.current;
      let meta = metaRef.current;
      for (const [bucket, id, value] of entries) {
        next = setEntry(next, bucket, id, value, now);
        if (online) meta = markDirty(meta, bucket, id);
      }
      commit(next);
      if (online) {
        commitMeta(meta);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(flushNow, FLUSH_DELAY);
      }
    },
    [online, commit, commitMeta, flushNow],
  );

  const api = useMemo(
    () => ({
      progress,
      ready,
      synced,
      syncing,
      cloud: online,

      setVocab: (id, status) => update([['vocab', id, status]]),

      /**
       * Gắn sao một từ — "nghĩa thì nhớ rồi, nhưng hay quên mặt chữ".
       * Cố ý TÁCH khỏi vocab known/unknown: một từ đã đánh dấu "đã biết" sẽ biến khỏi bộ thẻ,
       * nhưng vẫn cần lôi ra nhìn lại mặt chữ. Hai chuyện khác nhau nên là hai trường khác nhau.
       */
      setStar: (id, on) => update([['star', id, Boolean(on)]]),

      /**
       * Học lại từ đầu các từ `ids`. Ghi `null` cho từng id thay vì xóa: xóa thì lần gộp sau bản trên
       * cloud lại dựng hết dậy; `null` là bia mộ, đè được lên giá trị cũ. KHÔNG đụng tới sao.
       */
      resetVocab: (ids) => update(ids.map((id) => ['vocab', id, null])),

      /** Ghi một lần trả lời câu nghe / ngữ pháp. Số lần thử cộng dồn để biết khi nào cho bỏ qua. */
      answer: (id, picked, correct) => {
        const tries = (stateRef.current.listen[id]?.tries || 0) + 1;
        update([['listen', id, { picked, correct, tries }]]);
      },

      /** Lưu từng dòng chép chính tả theo id câu. */
      setDictation: (id, lines) => update([['dictation', id, lines]]),

      /** Lưu MỘT lượt thi đã nộp. Khoá là thời điểm bắt đầu nên lượt mới không bao giờ đè lượt cũ. */
      saveAttempt: (attempt) => update([['exams', attempt.id, attempt]]),
    }),
    [progress, ready, synced, syncing, online, update],
  );

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress phải nằm trong <ProgressProvider>');
  return ctx;
}
