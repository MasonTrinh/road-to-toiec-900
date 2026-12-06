// Một bộ bài (set) trong app thuộc loại nào? Hai họ:
//
//   family 'toeic-part'   đúng một Part 1–7 của đề thật   (xem parts.js)
//   family 'practice'     bài tập tự luyện, không phải Part  (xem practiceTypes.js)
//
// Dữ liệu có thể nói thẳng bằng trường `type` ('part-3', 'grammar-drill'…); không
// có thì suy từ `part`, `mode`, `kind`. Suy không ra thì trả 'unknown' chứ KHÔNG
// đoán — để test bắt được chỗ dữ liệu còn thiếu.

import { PRACTICE_TYPES } from './practiceTypes.js';
import { TOEIC_PARTS, getPart } from './parts.js';

export const FAMILY = Object.freeze({ TOEIC_PART: 'toeic-part', PRACTICE: 'practice', UNKNOWN: 'unknown' });

const partResult = (part, extra = {}) => ({
  family: FAMILY.TOEIC_PART, type: `part-${part}`, part, section: TOEIC_PARTS[part].section, ...extra,
});
const practiceResult = (key, extra = {}) => ({ family: FAMILY.PRACTICE, type: key, part: null, section: null, ...extra });

/**
 * @param {object} set  bộ nghe (`listening`) hoặc bộ bài tập (`exercises`)
 * @param {'listening'|'exercises'} collection  bộ nằm ở collection nào
 * @returns {{ family: string, type: string, part: number|null, section: string|null, relatedPart?: number|null }}
 */
export function classifySet(set, collection) {
  if (!set) return { family: FAMILY.UNKNOWN, type: 'unknown', part: null, section: null };

  // 1) Dữ liệu tự khai: `type: 'part-5'` hoặc tên một practice type.
  if (typeof set.type === 'string') {
    const m = /^part-([1-7])$/.exec(set.type);
    if (m) return partResult(Number(m[1]));
    if (PRACTICE_TYPES[set.type]) {
      const related = PRACTICE_TYPES[set.type].relatesToPart && getPart(set.part) ? set.part : null;
      return practiceResult(set.type, { relatedPart: related });
    }
  }

  if (collection === 'listening') {
    if (set.mode === 'dictation') {
      if (set.code === 'words') return practiceResult('vocabulary-dictation');
      return getPart(set.part)
        ? practiceResult('listening-dictation', { relatedPart: set.part })
        : practiceResult('legacy-listening');
    }
    if (getPart(set.part)?.section === 'listening') return partResult(set.part);
    if (set.part === undefined || set.part === null) return practiceResult('legacy-listening');
  }

  if (collection === 'exercises') {
    if (set.kind === 'rewrite') return practiceResult('sentence-rewrite');
    if (getPart(set.part)?.section === 'reading') return partResult(set.part);
    if (set.part === undefined || set.part === null) return practiceResult('grammar-drill');
  }

  return { family: FAMILY.UNKNOWN, type: 'unknown', part: null, section: null };
}
