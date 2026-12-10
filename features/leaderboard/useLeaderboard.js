'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { fetchTopScores, publishScore } from '@/services/customerService';
import { scoreOfProgress } from './score';

// Chờ tiến độ ĐỒNG BỘ XONG rồi mới ghi điểm.
//
// Điểm tính từ kho tiến độ ở máy, mà kho đó chỉ ĐẦY ĐỦ sau khi đã kéo bản trên Firestore về. Ghi
// ngay lúc mở trang là ghi điểm hụt của người vừa đổi máy — họ sẽ thấy mình tụt hạng không hiểu
// vì sao. Đợi cờ `synced` rồi chờ thêm một nhịp cho các thay đổi liền kề lắng xuống.
const SETTLE = 1500;

/**
 * Bảng xếp hạng cho trang chủ.
 *
 * Trả về cả bảng lẫn điểm của chính mình, và tự ghi điểm mình lên bảng khi đã
 * đăng nhập thật. Người đang ẩn danh vẫn ĐỌC được bảng, chỉ không lên bảng —
 * họ không có tên, và mỗi trình duyệt lại đẻ một uid ẩn danh mới.
 */
export function useLeaderboard({ enabled = true } = {}) {
  const { uid, anonymous, name, email, photo, cloud } = useAuth();
  const { progress, synced } = useProgress();
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myScore, setMyScore] = useState(0);

  const load = useCallback(async () => {
    const { rows: got, error: err } = await fetchTopScores();
    setRows(got);
    setError(err);
    setLoading(false);
  }, []);

  // `enabled` đọc qua ref chứ không qua dependency: nó được dùng bên trong một
  // setTimeout, mà cho nó vào deps thì mỗi lần đóng/mở modal lại reset đồng hồ
  // chờ-lắng, đẩy lùi việc ghi điểm. Ref cho closure thấy giá trị mới nhất mà
  // không phải dựng lại effect.
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // 1) Chỉ ĐỌC bảng khi thật sự cần nhìn (modal mở).
  // Bảng nằm sau một nút bấm, nên đọc sẵn cho mọi lượt mở trang chủ là trả tiền
  // đọc Firestore cho phần lớn người chẳng bao giờ bấm vào.
  useEffect(() => {
    if (!cloud) {
      setLoading(false); // không có Firestore thì không có gì để chờ
      return;
    }
    if (!enabled) return;
    load();
  }, [cloud, enabled, load]);

  // 2) Đợi lắng rồi ghi điểm của mình, xong tải lại bảng để thấy hạng mới.
  useEffect(() => {
    if (!cloud || !uid || anonymous || !synced) return undefined;

    let alive = true;
    const t = setTimeout(async () => {
      const score = scoreOfProgress(progressRef.current);
      if (!alive) return;
      setMyScore(score);

      const label = (name || '').trim() || (email || '').split('@')[0];
      if (!label) return;

      // Ghi xong chỉ tải lại khi bảng ĐANG mở — đóng thì chẳng ai nhìn, mà lần
      // mở sau vẫn tải mới.
      if (await publishScore({ uid, name: label, photo, score })) {
        if (alive && enabledRef.current) load();
      }
    }, SETTLE);

    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [cloud, uid, anonymous, synced, name, email, photo, load]);

  return { rows, error, loading, myScore, me: uid };
}
