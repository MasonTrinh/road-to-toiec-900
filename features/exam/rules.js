// Luật của phòng thi. Không React, không fetch — có test riêng:
//   npm run test:exam
//
// Một đề trong phòng thi là MỘT đề TOEIC Listening & Reading trọn vẹn: 200 câu,
// 7 Part, lấy nguyên từ một bộ đề (content/exam/<form>.json). Không rút câu từ
// bài tập các buổi, không ghép câu của hai đề — nên hai đề không bao giờ trùng
// câu nào.

import { PART_NUMBERS, TOEIC_PARTS, TOEIC_SECTIONS, getPart } from '../../shared/constants/toeic/index.js';

/**
 * Cấu trúc đề thật, lấy từ shared/constants/toeic (nguồn duy nhất của "Part n là gì").
 * Dạng rút gọn cho phòng thi: số Part, phần, tên và số câu.
 */
export const PARTS = PART_NUMBERS.map((n) => ({
  part: n,
  section: TOEIC_PARTS[n].section,
  label: TOEIC_PARTS[n].label,
  questions: TOEIC_PARTS[n].questions,
}));

export const SECTIONS = Object.values(TOEIC_SECTIONS).map((x) => ({ kind: x.key, label: x.label }));

export const partSpec = (part) => (getPart(part) ? PARTS.find((p) => p.part === part) : null);

/** "Part 3 — Hội thoại ngắn" */
export const partTitle = (part) => `Part ${part} — ${partSpec(part)?.label ?? ''}`;

/**
 * Giờ phần Reading theo nhịp đề thật: 75 phút cho 100 câu, tức 45 giây một
 * câu. Thi riêng một Part Đọc thì giữ đúng tỉ lệ đó.
 *
 * Phần Listening KHÔNG có hằng số giờ: nó dài đúng bằng băng (tổng độ dài các
 * file audio, đo lúc sinh audio), giống phòng thi thật — hết băng là hết giờ.
 */
export const READING_SECONDS_PER_QUESTION = 45;

/** Một đề có dùng được không: đủ câu, câu nào cũng có đáp án. */
export function isCompleteForm(form) {
  const questions = (form?.sets || []).flatMap((s) => s.questions || []);
  return questions.length > 0 && questions.every((q) => q.answer);
}
