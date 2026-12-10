// Hằng số TOEIC khớp đề thật, và mọi bộ bài trong content/ đều có type rõ ràng.
//   npm run test:toeic-types
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import {
  FAMILY, PART_NUMBERS, PRACTICE_TYPES, TOEIC_PARTS, TOEIC_SECTIONS, TOTAL_QUESTIONS,
  classifySet, getPart, partOfQuestionNumber, partsOfSection,
} from '../shared/constants/toeic/index.js';
import { PARTS } from '../features/exam/rules.js';

// 1. Cấu trúc đề thật: 200 câu = 100 nghe + 100 đọc, số câu và khoảng số khớp nhau.
assert.deepEqual(PART_NUMBERS, [1, 2, 3, 4, 5, 6, 7]);
assert.equal(PART_NUMBERS.reduce((n, p) => n + TOEIC_PARTS[p].questions, 0), TOTAL_QUESTIONS);
for (const section of Object.values(TOEIC_SECTIONS)) {
  assert.equal(partsOfSection(section.key).reduce((n, p) => n + TOEIC_PARTS[p].questions, 0), section.questions, section.key);
}
let next = 1;
for (const p of PART_NUMBERS) {
  const [from, to] = TOEIC_PARTS[p].numbers;
  assert.equal(from, next, `Part ${p} bắt đầu đúng sau Part ${p - 1}`);
  assert.equal(to - from + 1, TOEIC_PARTS[p].questions, `Part ${p} đủ số câu`);
  next = to + 1;
}
assert.equal(next - 1, TOTAL_QUESTIONS);
console.log('✓ 7 Part, 100 nghe + 100 đọc, số câu liên tục 1–200');

// 2. Nhóm câu: Part 3/4/6 chia nhóm đúng, Part 7 chia ba khối cộng đủ 54.
for (const p of [3, 4, 6]) {
  const g = TOEIC_PARTS[p].groups;
  assert.equal(g.count * g.size, TOEIC_PARTS[p].questions, `Part ${p}`);
}
assert.equal(TOEIC_PARTS[7].structure.reduce((n, b) => n + b.questions, 0), 54);
assert.deepEqual(TOEIC_PARTS[2].choices, ['A', 'B', 'C']);
assert.ok(TOEIC_PARTS[1].display.optionsPrinted === false && TOEIC_PARTS[2].display.optionsPrinted === false);
assert.ok([3, 4, 5, 6, 7].every((p) => TOEIC_PARTS[p].display.optionsPrinted));
console.log('✓ nhóm câu Part 3/4/6/7 và số phương án đúng định dạng đề');

// 3. Phòng thi dùng chung hằng số này.
assert.deepEqual(PARTS.map((p) => [p.part, p.questions]), PART_NUMBERS.map((p) => [p, TOEIC_PARTS[p].questions]));
assert.equal(partOfQuestionNumber(7), 2);
assert.equal(partOfQuestionNumber(101), 5);
assert.equal(partOfQuestionNumber(201), null);
assert.equal(getPart(8), null);
console.log('✓ phòng thi lấy cấu trúc từ shared/constants/toeic');

// 4. Mọi bộ bài trong content/ phân loại được — không còn "unknown".
const counts = new Map();
let sets = 0;
const unknown = [];
if (existsSync('content')) {
  for (const dir of readdirSync('content').filter((d) => d.startsWith('day-'))) {
    for (const collection of ['listening', 'exercises']) {
      const file = `content/${dir}/${collection}.json`;
      if (!existsSync(file)) continue;
      for (const set of JSON.parse(readFileSync(file, 'utf8')).items) {
        const c = classifySet(set, collection);
        sets += 1;
        counts.set(c.type, (counts.get(c.type) || 0) + 1);
        if (c.family === FAMILY.UNKNOWN) unknown.push(`${dir}/${collection}/${set.code || set.id}`);
        if (c.family === FAMILY.TOEIC_PART) assert.equal(c.section, TOEIC_PARTS[c.part].section);
        if (c.family === FAMILY.PRACTICE) assert.ok(PRACTICE_TYPES[c.type], c.type);
      }
    }
  }
  assert.deepEqual(unknown, [], `Bộ chưa phân loại được: ${unknown.join(', ')}`);
  console.log(`✓ ${sets} bộ bài đều có type — ${[...counts].sort().map(([k, v]) => `${k}:${v}`).join(' ')}`);
} else {
  console.log('• bỏ qua phân loại content/ (không có thư mục content/ trên máy này)');
}

// 5. Suy luận type từ dữ liệu, kể cả khi dữ liệu tự khai.
assert.equal(classifySet({ part: 3, mode: 'choice' }, 'listening').type, 'part-3');
assert.equal(classifySet({ part: 4, mode: 'dictation' }, 'listening').type, 'listening-dictation');
assert.equal(classifySet({ part: 4, mode: 'dictation' }, 'listening').relatedPart, 4);
assert.equal(classifySet({ mode: 'dictation', code: 'words', part: 1 }, 'listening').type, 'vocabulary-dictation');
assert.equal(classifySet({ mode: 'choice' }, 'listening').type, 'legacy-listening');
assert.equal(classifySet({ part: 7, kind: 'choice' }, 'exercises').type, 'part-7');
assert.equal(classifySet({ kind: 'rewrite' }, 'exercises').type, 'sentence-rewrite');
assert.equal(classifySet({ kind: 'choice' }, 'exercises').type, 'grammar-drill');
assert.equal(classifySet({ type: 'part-2' }, 'listening').part, 2);
assert.equal(classifySet({ part: 5 }, 'listening').type, 'unknown');
console.log('✓ classifySet: Part thật, bài luyện kỹ năng, bộ chưa ghi Part, và trường hợp lạ');
