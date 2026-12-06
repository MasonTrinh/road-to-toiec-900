// Hình dạng tiến độ trên Firestore ⇄ kho phẳng của app.
//   node scripts/test-progress-shape.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { allKeys, docsFor, planPush, stateFromDocs } from '../services/progressShape.js';
import { setEntry } from '../features/progress/engine.js';
import { EMPTY, mergeDay } from '../features/progress/merge.js';

const T1 = '2026-09-04T10:00:00.000Z';
const T2 = '2026-09-04T11:00:00.000Z';
const T3 = '2026-09-04T12:00:00.000Z';

let s = { ...EMPTY, updatedAt: '' };
s = setEntry(s, 'vocab', 'd1-v01', 'known', T1);
s = setEntry(s, 'vocab', 'd1-v02', 'unknown', T1);
s = setEntry(s, 'vocab', 'd1-v03', null, T1);
s = setEntry(s, 'star', 'd1-v02', true, T2);
s = setEntry(s, 'star', 'd1-v04', false, T2);
s = setEntry(s, 'listen', 'd1-hw1-03', { picked: 'B', correct: false, tries: 2 }, T1);
s = setEntry(s, 'dictation', 'd1-p11-01', ['is typing', '', ''], T1);
s = setEntry(s, 'exams', T1, { id: T1, correct: 120, answers: [] }, T1);

// 1) Ghi hết rồi dựng lại ra y hệt, kể cả mốc của từng mục.
const docs = docsFor(s, allKeys(s));
const rows = { vocabulary: [], answers: [], dictation: [], exams: [] };
for (const d of docs) rows[d.collection].push({ id: d.id, ...d.data });
const back = stateFromDocs(rows);
for (const b of ['vocab', 'star', 'listen', 'dictation', 'exams']) assert.deepEqual(back[b], s[b], b);
assert.deepEqual(back.at, s.at, 'mốc từng mục khớp');

// 2) vocab + star của cùng một từ nằm chung MỘT doc, mỗi trường mang mốc riêng; doc không chứa buổi.
const v2 = docs.find((d) => d.collection === 'vocabulary' && d.id === 'd1-v02').data;
assert.deepEqual(v2, { status: 'unknown', statusAt: T1, star: true, starAt: T2, updatedAt: T2 });
assert.equal(docs.some((d) => 'day' in d.data), false, 'không doc nào gắn với buổi');
assert.equal(docs.length, 4 + 1 + 1 + 1, '4 doc từ (vocab và star chung doc) + câu nghe + chép + lượt thi');

// 3) Chỉ ghi các khoá đã sửa: bấm một sao là đúng một doc nhỏ.
const one = docsFor(setEntry(s, 'star', 'd1-v01', true, T3), ['star/d1-v01']);
assert.equal(one.length, 1);
assert.deepEqual(one[0].data, { star: true, starAt: T3, updatedAt: T3 });

// 4) Bia mộ: bỏ sao ghi `star:false`, học lại ghi `status:null` — vẫn là doc, không xoá.
assert.equal(docsFor(setEntry(s, 'star', 'd1-v02', false, T3), ['star/d1-v02'])[0].data.star, false);
assert.equal(docsFor(setEntry(s, 'vocab', 'd1-v01', null, T3), ['vocab/d1-v01'])[0].data.status, null);

// 5) Chưa có gì thì dựng ra kho rỗng.
assert.deepEqual(stateFromDocs().vocab, {});

// 6) planPush: cloud chưa có → ghi; cloud có bản mới hơn → bỏ; máy mới hơn → ghi.
const remote = stateFromDocs({ vocabulary: [{ id: 'd1-v01', status: 'unknown', statusAt: T3, updatedAt: T3 }] });
assert.deepEqual(planPush(s, remote, ['vocab/d1-v01', 'vocab/d1-v02']), ['vocab/d1-v02']);
const older = stateFromDocs({ vocabulary: [{ id: 'd1-v01', status: 'unknown', statusAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' }] });
assert.deepEqual(planPush(s, older, ['vocab/d1-v01']), ['vocab/d1-v01']);

// 7) Gộp theo TỪNG MỤC: bản có mốc cả-bản mới hơn vẫn không đè mục được sửa sau ở bản kia.
{
  const a = setEntry(setEntry({ ...EMPTY, updatedAt: '' }, 'star', 'w', true, T1), 'vocab', 'other', 'known', T3); // cả bản = T3
  const b = setEntry({ ...EMPTY, updatedAt: '' }, 'star', 'w', false, T2);                                           // w sửa sau (T2 > T1)
  assert.equal(mergeDay(a, b).star.w, false);
  assert.equal(mergeDay(b, a).star.w, false);
  assert.equal(mergeDay(a, b).vocab.other, 'known');
}

// 8) id làm tên doc: không được có "/" (sẽ thành đường dẫn khác) ở bất kỳ nội dung nào.
const bad = [];
if (existsSync('content/library')) {
  for (const col of readdirSync('content/library')) {
    for (const f of readdirSync(`content/library/${col}`)) {
      const { items } = JSON.parse(readFileSync(`content/library/${col}/${f}`, 'utf8'));
      for (const item of items) {
        for (const id of [item.id, ...(item.questions || []).map((q) => q.id)]) {
          if (!id || id.includes('/') || id === '.' || id === '..' || id.length > 400) bad.push(`${col}/${f}: ${id}`);
        }
      }
    }
  }
}
assert.deepEqual(bad, [], 'id không dùng được làm tên doc');

console.log('✓ hình dạng tiến độ: ghi/đọc khớp, doc không gắn buổi, chỉ ghi phần sửa, bia mộ, gộp theo từng mục, id hợp lệ');
