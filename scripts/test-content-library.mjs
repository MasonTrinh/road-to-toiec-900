// Thư viện item + danh sách buổi: mọi buổi dựng lại được, và đảo thứ tự / chuyển item là an toàn.
//   node scripts/test-content-library.mjs
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { buildDayFiles, readDayIndex, readLibrary, readManifest } from './lib/content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const lib = readLibrary(ROOT);
const slugs = readDayIndex(ROOT);

// 1) Mọi buổi trong days.json có manifest, và mọi id trong manifest có trong thư viện.
const files = Object.fromEntries(slugs.map((slug) => [slug, buildDayFiles(lib, readManifest(ROOT, slug))]));
assert.equal(readdirSync(path.join(ROOT, 'content', 'days')).length, slugs.length, 'content/days/ khớp content/days.json');

// 2) Id dùng được làm tên doc Firestore (không "/", không rỗng) ở MỌI collection.
for (const [collection, items] of lib) {
  for (const id of items.keys()) assert.ok(id && !id.includes('/') && id !== '.' && id !== '..' && id.length <= 400, `${collection}: id không hợp lệ "${id}"`);
}

// 3) Không item mồ côi: item có trong thư viện mà không buổi nào dùng thì sẽ không bao giờ tới người học.
const used = new Map();
for (const slug of slugs) for (const [c, s] of Object.entries(readManifest(ROOT, slug).sections)) for (const id of s.items) used.set(`${c}/${id}`, (used.get(`${c}/${id}`) || 0) + 1);
const orphans = [...lib].flatMap(([c, items]) => [...items.keys()].filter((id) => !used.has(`${c}/${id}`)).map((id) => `${c}/${id}`));
assert.deepEqual(orphans, [], `item mồ côi: ${orphans.slice(0, 5).join(', ')}`);

// 4) Đảo thứ tự lý thuyết chỉ đổi thứ tự, không mất item; chuyển một khối sang buổi khác thì buổi đó có nó.
const a = readManifest(ROOT, 'day-4'); // 10 khối lý thuyết
const reversed = { ...a, sections: { ...a.sections, theory: { ...a.sections.theory, items: [...a.sections.theory.items].reverse() } } };
const before = files['day-4'].theory.items.map((i) => i.id);
const after = buildDayFiles(lib, reversed).theory.items.map((i) => i.id);
assert.deepEqual(after, [...before].reverse());
const moved = a.sections.theory.items[0];
const b = readManifest(ROOT, 'day-5');
const day5 = buildDayFiles(lib, { ...b, sections: { ...b.sections, theory: { ...b.sections.theory, items: [...b.sections.theory.items, moved] } } });
assert.equal(day5.theory.items.at(-1).id, moved, 'khối chuyển sang buổi khác xuất hiện ở cuối');

// 5) id trỏ tới item không có thì báo rõ, không im lặng.
assert.throws(() => buildDayFiles(lib, { ...a, sections: { theory: { items: ['không-có'] } } }), /không có trong thư viện/);

const total = [...lib.values()].reduce((n, m) => n + m.size, 0);
console.log(`✓ thư viện: ${total} item, ${slugs.length} buổi dựng được, đảo thứ tự / chuyển buổi đúng, không mồ côi, id hợp lệ`);
