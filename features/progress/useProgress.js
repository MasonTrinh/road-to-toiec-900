'use client';

// TIẾN ĐỘ học — tách hẳn khỏi NỘI DUNG.
//
// Hai tầng, cố ý:
//   localStorage  ghi ngay, đọc ngay, chạy được cả khi mất mạng   → là nguồn dùng để render
//   Firestore     đồng bộ nền, để đổi máy vẫn còn tiến độ          → là nguồn dùng chung
//
// Vì sao localStorage vẫn giữ dù đã có Firestore: mỗi lần lật một cái thẻ mà phải
// chờ round-trip mạng thì dùng rất khó chịu, và mất mạng là app đơ. Ghi local trước,
// đẩy lên sau — người học không bao giờ phải chờ.
//
//   { "day-1": {
//       vocab:     { "d1-v06": "known" | "unknown" | null },
//       star:      { "d1-v06": true },
//       listen:    { "d1-hw1-03": { picked: "B", correct: false, tries: 2 } },
//                  (cả câu trắc nghiệm ngữ pháp "d4-ex1-03" cũng ghi ở đây — cùng dạng)
//       dictation: { "d1-p11-01": ["is typing on a keyboard", "", ""] },
//       updatedAt: "2026-09-04T10:22:00.000Z"
//   } }
//
// Trên Firestore tiến độ tách thành doc phẳng theo từng từ / câu / lượt thi (xem
// services/progressShape.js) để truy vấn xuyên buổi; hook này vẫn nhìn theo từng buổi.
// uid là người đã đăng nhập Google (xem features/auth/AuthProvider): mở máy nào cũng là
// một tiến độ. Chỉ ghi phần KHÁC so với bản cloud đã biết (baseRef), không ghi cả buổi.
//
// KHÁCH (chưa đăng nhập) thì CHỈ lưu localStorage, không chạm Firestore: mỗi trình duyệt
// đẻ một uid ẩn danh riêng nên doc ghi lên chỉ là rác không ai dùng lại. Đăng nhập xong
// mới đẩy toàn bộ tiến độ ở máy lên tài khoản — xem mergeLocalIntoAccount.

import { useCallback, useEffect, useRef, useState } from 'react';
import { getDayProgress, saveDayProgress } from '@/services/progressService';
import { useAuth } from '@/features/auth/AuthProvider';
import { EMPTY, mergeDay } from './merge';
import { readDay, writeDay } from './localStore';

const SYNC_DELAY = 1200; // gộp nhiều thay đổi liên tiếp thành một lần ghi

// Bản cloud mà phiên này đã biết, theo `uid/buổi`. Có rồi thì mở lại buổi đó không phải đọc
// lại Firestore (mỗi lần đọc là hàng chục doc), và vẫn biết cần ghi những gì.
const cloudBase = new Map();

export function useProgress(daySlug) {
  const { uid, anonymous, cloud } = useAuth();

  // Không đọc localStorage lúc render đầu — server và client phải khớp,
  // nếu không React báo hydration mismatch.
  const [day, setDay] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const timerRef = useRef(null);
  const latestRef = useRef(EMPTY);
  const baseKey = `${uid}/${daySlug}`;

  // 1) Đọc local trước để render ngay.
  // 2) Rồi lấy bản trên Firestore và GỘP hai bên — không bên nào đè bên nào.
  // Chạy lại mỗi khi uid đổi (đăng nhập / đăng xuất). Khách thì dừng ở bước đọc local.
  useEffect(() => {
    let alive = true;

    const local = readDay(daySlug);
    latestRef.current = local;
    setDay(local);
    setReady(true);

    if (!cloud || !uid || anonymous) return undefined;

    if (cloudBase.has(baseKey)) return undefined; // phiên này đã đồng bộ buổi này rồi

    (async () => {
      let remote;
      try {
        const data = await getDayProgress(uid, daySlug);
        if (!alive) return;
        remote = { ...EMPTY, ...(data || {}) };
      } catch (e) {
        console.warn('[progress] không đọc được tiến độ từ Firestore:', e.message);
        return;
      }

      const merged = mergeDay(latestRef.current, remote);
      if (!alive) return;
      latestRef.current = merged;
      setDay(merged);
      writeDay(daySlug, merged);

      // Bản gộp có gì mà cloud chưa có thì đẩy ngược lên, để máy kia mở ra là thấy.
      cloudBase.set(baseKey, remote);
      try {
        await saveDayProgress(uid, daySlug, merged, remote);
        cloudBase.set(baseKey, merged);
      } catch (e) {
        console.warn('[progress] không ghi được bản gộp lên Firestore:', e.message);
      }
    })();

    return () => {
      alive = false;
    };
  }, [daySlug, uid, anonymous, cloud, baseKey]);

  /** Đẩy lên Firestore, có debounce. Lỗi mạng thì bỏ qua — local vẫn giữ nguyên. */
  const scheduleSync = useCallback(
    (next) => {
      if (!cloud || !uid || anonymous) return; // khách: chỉ lưu ở máy
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        setSyncing(true);
        try {
          await saveDayProgress(uid, daySlug, next, cloudBase.get(baseKey) || EMPTY);
          cloudBase.set(baseKey, next);
        } catch (e) {
          console.warn('[progress] không ghi được lên Firestore:', e.message);
        } finally {
          setSyncing(false);
        }
      }, SYNC_DELAY);
    },
    [daySlug, uid, anonymous, cloud, baseKey],
  );

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const write = useCallback(
    (updater) => {
      const next = { ...updater(latestRef.current), updatedAt: new Date().toISOString() };
      latestRef.current = next;
      setDay(next);
      writeDay(daySlug, next);
      scheduleSync(next);
    },
    [daySlug, scheduleSync],
  );

  const setVocab = useCallback(
    (id, status) => write((p) => ({ ...p, vocab: { ...p.vocab, [id]: status } })),
    [write],
  );

  /**
   * Gắn sao một từ — "nghĩa thì nhớ rồi, nhưng hay quên mặt chữ".
   *
   * Cố ý TÁCH khỏi vocab known/unknown: một từ đã đánh dấu "đã biết" sẽ biến
   * khỏi bộ thẻ, nhưng vẫn cần lôi ra nhìn lại mặt chữ. Hai chuyện khác nhau
   * nên là hai trường khác nhau.
   */
  const setStar = useCallback(
    (id, on) => write((p) => ({ ...p, star: { ...p.star, [id]: Boolean(on) } })),
    [write],
  );

  /**
   * Học lại từ đầu. Ghi `null` cho từng id thay vì xóa trắng object: xóa trắng
   * thì lần gộp sau bản trên cloud lại dựng hết dậy. `null` là bia mộ, nó đè
   * được lên giá trị cũ nên việc reset mới truyền sang máy khác.
   *
   * KHÔNG đụng tới `star`: sao là ghi chú riêng của người học, học lại từ đầu
   * không có nghĩa là vứt hết đánh dấu đi.
   */
  const resetVocab = useCallback(
    () =>
      write((p) => ({
        ...p,
        vocab: Object.fromEntries(Object.keys(p.vocab).map((id) => [id, null])),
      })),
    [write],
  );

  /** Ghi một lần trả lời câu nghe. Số lần thử cộng dồn để biết khi nào cho bỏ qua. */
  const answer = useCallback(
    (id, picked, correct) =>
      write((p) => {
        const prev = p.listen[id] || { tries: 0 };
        return { ...p, listen: { ...p.listen, [id]: { picked, correct, tries: prev.tries + 1 } } };
      }),
    [write],
  );

  /**
   * Lưu MỘT lượt thi đã nộp. Khoá là thời điểm bắt đầu, nên lượt mới không bao
   * giờ đè lượt cũ — khác hẳn các bucket kia vốn ghi đè trạng thái hiện tại.
   */
  const saveAttempt = useCallback(
    (attempt) => write((p) => ({ ...p, exams: { ...p.exams, [attempt.id]: attempt } })),
    [write],
  );

  /** Lưu từng dòng chép chính tả theo id câu. */
  const setDictation = useCallback(
    (id, lines) => write((p) => ({ ...p, dictation: { ...p.dictation, [id]: lines } })),
    [write],
  );

  return {
    day,
    ready,
    syncing,
    cloud,
    setVocab,
    setStar,
    resetVocab,
    answer,
    setDictation,
    saveAttempt,
  };
}
