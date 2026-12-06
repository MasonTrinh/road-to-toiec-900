// Điểm để xếp hạng. Thuần hàm, không React, không mạng — có test riêng:
//   npm run test:score
//
// Điểm TUYỆT ĐỐI chứ không phải phần trăm. Phần trăm thì người học xong một
// buổi (100%) đứng trên người học hai buổi (80%) — thưởng sai thứ. Điểm tuyệt
// đối thưởng cho người làm nhiều hơn, và cộng dồn mãi được khi thêm buổi mới.
//
// Mỗi thứ làm xong là 1 điểm, không nhân hệ số: chưa có căn cứ nào để nói nghe
// đúng một câu khó gấp đôi thuộc một từ. Hệ số bịa ra chỉ làm bảng xếp hạng khó
// hiểu chứ không công bằng hơn.

/**
 * Điểm của cả kho tiến độ (một kho phẳng khoá theo id item, xem features/progress/merge.js).
 *
 * Cố ý KHÔNG cần tới nội dung bài học: điểm chỉ đếm việc đã làm, không so với tổng số việc.
 * Nhờ vậy tính được ngay mà không phải chờ tải nội dung, và thêm buổi mới cũng không làm điểm
 * cũ của ai thay đổi — chuyển item giữa các buổi cũng vậy.
 */
export function scoreOfProgress(progress) {
  if (!progress) return 0;

  const known = Object.values(progress.vocab || {}).filter((s) => s === 'known').length;
  const listen = Object.values(progress.listen || {}).filter((a) => a?.correct).length;

  return known + listen;
}

/** Tên hiển thị trên bảng. Không có tên thì lấy phần trước @ của email. */
export function displayNameOf({ name, email }) {
  const clean = (name || '').trim();
  if (clean) return clean;
  const local = (email || '').split('@')[0];
  return local || 'Guest learner';
}
