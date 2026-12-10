export const LESSONS_PER_PHASE = 10;

/**
 * Mỗi Phase gồm 10 buổi liền nhau theo số buổi: 1–10 là Phase 1, 11–20 là Phase 2…
 * Tính từ `no` chứ không đọc trường `phase` lưu trong dữ liệu, nên buổi mới thêm
 * tự rơi vào đúng Phase mà không phải sửa tay.
 */
export const phaseOf = (day) => Math.max(1, Math.ceil((day.no || 1) / LESSONS_PER_PHASE));

export function lessonPhases(days) {
  const groups = new Map();
  for (const day of days) {
    const phase = phaseOf(day);
    if (!groups.has(phase)) groups.set(phase, []);
    groups.get(phase).push(day);
  }
  return [...groups].sort(([a], [b]) => a - b).map(([phase, lessons]) => ({
    phase,
    days: [...lessons].sort((a, b) => a.no - b.no),
  }));
}
