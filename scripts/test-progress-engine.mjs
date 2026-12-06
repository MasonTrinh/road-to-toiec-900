// Động cơ đồng bộ tiến độ (features/progress/engine.js) chạy với một "cloud" giả trong bộ nhớ:
// hai máy, mất mạng, xung đột, đổi tài khoản.
//   node scripts/test-progress-engine.mjs
import assert from 'node:assert/strict';
import { EMPTY } from '../features/progress/merge.js';
import { EMPTY_META, flush, markDirty, setEntry, sync } from '../features/progress/engine.js';
import { docsFor, stateFromDocs } from '../services/progressShape.js';

/** Cloud giả: mỗi lần ghi nhận một `syncedAt` tăng dần, như giờ server. */
function fakeCloud() {
  const docs = new Map(); // "uid|collection/id" → data
  let clock = 0;
  let online = true;
  let pulled = 0;
  return {
    setOnline: (v) => { online = v; },
    get pulled() { return pulled; },
    size: (uid) => [...docs.keys()].filter((k) => k.startsWith(`${uid}|`)).length,
    api(uid) {
      return {
        async pull(cursor) {
          if (!online) throw new Error('offline');
          const rows = { vocabulary: [], answers: [], dictation: [], exams: [] };
          let max = cursor || 0;
          for (const [k, data] of docs) {
            if (!k.startsWith(`${uid}|`) || data.syncedAt <= (cursor || 0)) continue;
            const [collection, id] = k.slice(uid.length + 1).split('/');
            rows[collection].push({ id, ...data });
            max = Math.max(max, data.syncedAt);
            pulled += 1;
          }
          return { state: stateFromDocs(rows), cursor: max || cursor };
        },
        async push(state, keys) {
          if (!online) throw new Error('offline');
          for (const { collection, id, data } of docsFor(state, keys)) {
            const k = `${uid}|${collection}/${id}`;
            docs.set(k, { ...(docs.get(k) || {}), ...data, syncedAt: ++clock });
          }
        },
      };
    },
  };
}

/** Một máy: kho + meta + các thao tác như app thật. */
function device(cloud, uid) {
  const d = { state: { ...EMPTY, updatedAt: '' }, meta: { ...EMPTY_META }, uid, t: 0 };
  d.set = (bucket, id, value, at) => {
    d.state = setEntry(d.state, bucket, id, value, at);
    d.meta = markDirty(d.meta, bucket, id);
  };
  d.sync = async () => { const r = await sync({ uid: d.uid, state: d.state, meta: d.meta, ...cloud.api(d.uid) }); d.state = r.state; d.meta = r.meta; return r; };
  d.flush = async () => { const r = await flush({ state: d.state, meta: d.meta, push: cloud.api(d.uid).push }); d.meta = r.meta; return r; };
  return d;
}
const T = (n) => `2026-12-0${n}T10:00:00.000Z`;

// 1) Khách học xong rồi đăng nhập: toàn bộ tiến độ ở máy lên tài khoản; máy thứ hai kéo về đủ.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u1');
  a.state = setEntry(setEntry(a.state, 'vocab', 'd1-v01', 'known', T(1)), 'star', 'd1-v01', true, T(1)); // làm lúc là khách: không dirty
  a.state = setEntry(a.state, 'listen', 'd1-hw1-01', { picked: 'B', correct: true, tries: 1 }, T(1));
  await a.sync();
  assert.equal(cloud.size('u1'), 2, 'vocab+star chung một doc, câu nghe một doc');
  const b = device(cloud, 'u1');
  await b.sync();
  assert.equal(b.state.vocab['d1-v01'], 'known');
  assert.equal(b.state.star['d1-v01'], true);
  assert.equal(b.state.listen['d1-hw1-01'].correct, true);
  console.log('✓ khách đăng nhập: tiến độ ở máy lên tài khoản, máy khác kéo về đủ');
}

// 2) Hai máy sửa hai thứ khác nhau → hội tụ, không ai làm mất của ai.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  await a.sync(); await b.sync();
  a.set('vocab', 'x', 'known', T(1)); b.set('vocab', 'y', 'known', T(2));
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.deepEqual(a.state.vocab, { x: 'known', y: 'known' });
  assert.deepEqual(b.state.vocab, a.state.vocab);
  console.log('✓ hai máy học hai phần khác nhau: hội tụ về cùng một kho');
}

// 3) Cùng một mục: bản sửa SAU thắng, kể cả khi máy kia vừa sửa chỗ khác (mốc của cả bản mới hơn).
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  await a.sync(); await b.sync();
  a.set('star', 'w', true, T(1));                 // A gắn sao lúc 1
  b.set('star', 'w', false, T(3));                // B bỏ sao lúc 3 → B thắng
  b.set('vocab', 'other', 'known', T(5));         // B sửa chỗ khác muộn hơn nhiều (mốc cả bản của B = 5)
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.equal(a.state.star.w, false); assert.equal(b.state.star.w, false);
  // đảo lại: A sửa sau thì A thắng dù mốc cả bản của B lớn hơn
  a.set('star', 'w', true, T(6)); await a.flush(); await b.sync();
  assert.equal(b.state.star.w, true, 'sửa sau thắng, không phụ thuộc mốc của cả bản');
  console.log('✓ xung đột theo từng mục: sửa sau thắng, bỏ sao truyền được');
}

// 4) Đồng bộ lần sau chỉ kéo phần MỚI.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  for (let i = 0; i < 50; i++) a.set('vocab', `w${i}`, 'known', T(1));
  await a.sync(); await b.sync();
  const first = cloud.pulled;
  a.set('vocab', 'w-new', 'known', T(2)); await a.flush();
  await b.sync();
  assert.equal(cloud.pulled - first, 1, 'chỉ kéo đúng 1 doc mới, không kéo lại 50 doc');
  assert.equal(b.state.vocab['w-new'], 'known');
  console.log('✓ đồng bộ tăng dần: lần sau chỉ kéo phần mới (1 doc thay vì 51)');
}

// 5) Mất mạng: giữ dirty, có mạng lại thì lên.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); await a.sync();
  cloud.setOnline(false);
  a.set('vocab', 'x', 'known', T(1));
  const r = await a.flush();
  assert.ok(r.error); assert.deepEqual(Object.keys(a.meta.dirty), ['vocab/x']);
  cloud.setOnline(true);
  await a.flush();
  assert.deepEqual(a.meta.dirty, {});
  const b = device(cloud, 'u'); await b.sync();
  assert.equal(b.state.vocab.x, 'known');
  console.log('✓ mất mạng: giữ lại, có mạng thì tự lên');
}

// 6) Đọc hỏng thì không ghi đè lên cloud.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); a.set('vocab', 'x', 'known', T(1)); await a.sync();
  const b = device(cloud, 'u'); b.set('vocab', 'x', 'unknown', T(0));
  cloud.setOnline(false);
  const r = await b.sync();
  assert.ok(r.error);
  cloud.setOnline(true);
  assert.equal(cloud.api('u') && (await cloud.api('u').pull(null)).state.vocab.x, 'known', 'cloud vẫn nguyên');
  console.log('✓ đọc hỏng thì không ghi đè cloud');
}

// 7) Đổi tài khoản trên cùng một máy → coi như lần đầu: không trộn tiến độ hai người.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'alice'); a.set('vocab', 'x', 'known', T(1)); await a.sync();
  const b = device(cloud, 'bob'); await b.sync();
  assert.deepEqual(b.state.vocab, {}, 'bob không thấy gì của alice');
  console.log('✓ mỗi tài khoản một kho riêng');
}

// 8) Thi: hai máy thi khác nhau thì giữ đủ cả hai lượt.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u'); await a.sync(); await b.sync();
  a.set('exams', T(1), { id: T(1), correct: 100 }, T(1)); b.set('exams', T(2), { id: T(2), correct: 120 }, T(2));
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.deepEqual(Object.keys(a.state.exams).sort(), [T(1), T(2)]);
  assert.deepEqual(Object.keys(b.state.exams).sort(), [T(1), T(2)]);
  console.log('✓ hai lượt thi ở hai máy: giữ đủ cả hai');
}

// 9) Item chuyển sang buổi khác: tiến độ KHÔNG đổi vì khoá chỉ theo id (không có khái niệm buổi).
{
  const doc = docsFor(setEntry({ ...EMPTY }, 'vocab', 'd1-v01', 'known', T(1)), ['vocab/d1-v01'])[0];
  assert.deepEqual(Object.keys(doc.data).sort(), ['status', 'statusAt', 'updatedAt']);
  console.log('✓ doc tiến độ không chứa buổi: chuyển item giữa các buổi không mất tiến độ');
}
