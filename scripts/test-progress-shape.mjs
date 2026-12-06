// Hình dạng tiến độ trên Firestore ⇄ hình dạng một buổi.
//   node scripts/test-progress-shape.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { assembleDay, diffDay, isEmptyDiff, setOfQuestion } from '../services/progressShape.js';
import { mergeDay } from '../features/progress/merge.js';

const T1 = '2026-09-04T10:00:00.000Z';
const T2 = '2026-09-04T11:00:00.000Z';

const day = {
  vocab: { 'd1-v01': 'known', 'd1-v02': 'unknown', 'd1-v03': null },
  star: { 'd1-v02': true, 'd1-v04': false },
  listen: { 'd1-hw1-03': { picked: 'B', correct: false, tries: 2 }, 'd4-ex1-03': { picked: 'A', correct: true, tries: 1 } },
  dictation: { 'd1-p11-01': ['is typing', '', ''] },
  exams: { '2026-09-04T09:00:00.000Z': { id: '2026-09-04T09:00:00.000Z', correct: 120, answers: [] } },
  updatedAt: T1,
};

// 1) Ghi toàn bộ rồi dựng lại ra y hệt.
const full = diffDay('day-1', day, {});
assert.deepEqual(Object.keys(full.vocabulary).sort(), ['d1-v01', 'd1-v02', 'd1-v03', 'd1-v04']);
assert.deepEqual(full.vocabulary['d1-v02'], { day: 'day-1', status: 'unknown', star: true, updatedAt: T1 });
assert.deepEqual(full.vocabulary['d1-v04'], { day: 'day-1', star: false, updatedAt: T1 });
assert.equal(full.answers['d1-hw1-03'].set, 'd1-hw1');
assert.equal(full.answers['d4-ex1-03'].set, 'd4-ex1');
const rows = (o) => Object.entries(o).map(([id, data]) => ({ id, ...data }));
const round = assembleDay({ vocabulary: rows(full.vocabulary), answers: rows(full.answers), exams: rows(full.exams), dayDoc: full.day });
assert.deepEqual(round, day, 'ghi rồi đọc lại phải ra đúng bản cũ');

// 2) Chỉ ghi phần khác: bấm một sao là một doc.
const toggled = { ...day, star: { ...day.star, 'd1-v01': true }, updatedAt: T2 };
const d = diffDay('day-1', toggled, day);
assert.deepEqual(Object.keys(d.vocabulary), ['d1-v01']);
assert.deepEqual(d.vocabulary['d1-v01'], { day: 'day-1', star: true, updatedAt: T2 });
assert.equal(Object.keys(d.answers).length + Object.keys(d.exams).length, 0);
assert.equal(d.day, null);
assert.equal(isEmptyDiff(diffDay('day-1', day, day)), true, 'không đổi thì không ghi gì');

// 3) Trả lời thêm một câu → đúng một doc answers; sửa chính tả → doc buổi.
const more = { ...day, listen: { ...day.listen, 'd1-hw1-04': { picked: 'C', correct: true, tries: 1 } }, dictation: { ...day.dictation, 'd1-p11-02': ['x'] }, updatedAt: T2 };
const d2 = diffDay('day-1', more, day);
assert.deepEqual(Object.keys(d2.answers), ['d1-hw1-04']);
assert.deepEqual(d2.day.dictation['d1-p11-02'], ['x']);

// 4) Bia mộ: bỏ sao ghi `star:false`, học lại ghi `status:null` — không xoá doc.
const cleared = { ...day, star: { ...day.star, 'd1-v02': false }, vocab: { ...day.vocab, 'd1-v01': null }, updatedAt: T2 };
const d3 = diffDay('day-1', cleared, day);
assert.equal(d3.vocabulary['d1-v02'].star, false);
assert.equal(d3.vocabulary['d1-v01'].status, null);

// 5) Chưa có gì thì dựng ra null (không bịa một buổi rỗng).
assert.equal(assembleDay({}), null);

// 6) Gộp qua cloud: máy A đánh sao, máy B học tiếp — không ai làm mất của ai.
const cloud = assembleDay({ vocabulary: rows(diffDay('day-1', day, {}).vocabulary) });
const merged = mergeDay({ ...day, star: { ...day.star, 'd1-v05': true }, updatedAt: T2 }, cloud);
assert.equal(merged.star['d1-v05'], true);
assert.equal(merged.star['d1-v02'], true);

// 7) id làm tên doc: không được có "/" (sẽ thành đường dẫn khác) ở bất kỳ nội dung nào.
const bad = [];
for (const dir of readdirSync('content', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  for (const name of ['vocabulary', 'listening', 'exercises']) {
    const file = `content/${dir.name}/${name}.json`;
    if (!existsSync(file)) continue;
    const { items } = JSON.parse(readFileSync(file, 'utf8'));
    for (const item of items) {
      for (const id of [item.id, ...(item.questions || []).map((q) => q.id)]) {
        if (!id || id.includes('/') || id === '.' || id === '..' || id.length > 400) bad.push(`${dir.name}/${name}: ${id}`);
      }
    }
  }
}
assert.deepEqual(bad, [], 'id không dùng được làm tên doc');
assert.equal(setOfQuestion('d1-hw1-03'), 'd1-hw1');

console.log('✓ hình dạng tiến độ: ghi/đọc khớp, chỉ ghi phần khác, bia mộ, id hợp lệ');
