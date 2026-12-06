// LUẬT GỘP hai bản tiến độ. Không import gì cả — cố ý, để `node` chạy thẳng
// được file này trong scripts/test-merge.mjs mà không phải dựng cả bundler.
//
// Đây là chỗ dễ mất dữ liệu nhất trong app, nên nó có test riêng:
//   npm run test:merge
//
// Tiến độ là MỘT kho phẳng của người học, khoá theo id của từng item (không theo buổi):
//
//   { vocab:  { "d1-v06": "known" | "unknown" | null },
//     star:   { "d1-v06": true },
//     listen: { "<qid>": { picked, correct, tries } },   (cả câu trắc nghiệm ngữ pháp)
//     dictation: { "<id>": ["dòng 1", …] },
//     exams:  { "<thời điểm bắt đầu>": { lượt thi đã nộp } },
//     at:     { "vocab/d1-v06": "<ISO>", … },            lúc từng mục được sửa lần cuối
//     updatedAt }
//
// `exams` là các LƯỢT THI, bất biến sau khi nộp: gộp hai máy chỉ là hợp hai tập id.
export const EMPTY = {
  vocab: {},
  star: {},
  listen: {},
  dictation: {},
  exams: {},
  at: {},
};
export const BUCKETS = ['vocab', 'star', 'listen', 'dictation', 'exams'];

/** Khoá của một mục trong `at`: "vocab/d1-v06". */
export const keyOf = (bucket, id) => `${bucket}/${id}`;

const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj || {}, id);

/** Lúc một mục được sửa: mốc riêng của nó, không có thì rơi về mốc của cả bản (dữ liệu cũ). */
const stampOf = (state, bucket, id) => state.at?.[keyOf(bucket, id)] || state.updatedAt || '';

/**
 * Gộp hai bản tiến độ.
 *
 * Gộp theo TỪNG MỤC (không phải cả bản):
 *   - mục chỉ có ở một bên            → giữ
 *   - mục có ở cả hai bên             → lấy của bên SỬA SAU (so `at` của mục đó)
 *   - riêng cái ĐÃ ĐẠT thì dính luôn  → listen.correct không bao giờ bị bản cũ hơn gỡ xuống,
 *                                       listen.tries lấy max
 *
 * `star` cố ý KHÔNG dính: nó là công tắc do người học tự bật tắt, gỡ sao ở máy
 * này thì máy kia cũng phải mất sao, nên bản sửa sau thắng là đúng.
 *
 * `null` là bia mộ (xem resetVocab): nó là một giá trị hợp lệ, bản sửa sau ghi
 * `null` đè lên là xóa thật, nhờ vậy bấm "học lại từ đầu" mới đồng bộ được.
 *
 * Hàm này ĐỐI XỨNG: mergeDay(a, b) cho kết quả y hệt mergeDay(b, a). Bằng thời điểm thì
 * so nội dung, để cả hai thứ tự đều ra cùng một kết quả.
 */
export function mergeDay(a = EMPTY, b = EMPTY) {
  const out = { at: {} };

  for (const bucket of BUCKETS) {
    const merged = {};
    const ids = new Set([...Object.keys(a[bucket] || {}), ...Object.keys(b[bucket] || {})]);

    for (const id of ids) {
      const inA = has(a[bucket], id);
      const inB = has(b[bucket], id);
      const x = a[bucket]?.[id];
      const y = b[bucket]?.[id];
      let winner;

      if (!inB) winner = 'a';
      else if (!inA) winner = 'b';
      else {
        const sa = stampOf(a, bucket, id);
        const sb = stampOf(b, bucket, id);
        winner = sa > sb ? 'a' : sb > sa ? 'b' : JSON.stringify(x) >= JSON.stringify(y) ? 'a' : 'b';
      }

      let value = winner === 'a' ? x : y;
      if (bucket === 'listen' && inA && inB && x && y && value) {
        value = { ...value, correct: Boolean(x.correct || y.correct), tries: Math.max(x.tries || 0, y.tries || 0) };
      }
      merged[id] = value;

      const stamp = [inA && stampOf(a, bucket, id), inB && stampOf(b, bucket, id)].filter(Boolean).sort().pop();
      if (stamp) out.at[keyOf(bucket, id)] = stamp;
    }
    out[bucket] = merged;
  }

  out.updatedAt = [a.updatedAt, b.updatedAt].filter(Boolean).sort().pop() || new Date().toISOString();
  return out;
}
