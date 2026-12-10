#!/usr/bin/env node
// Chuyển nội dung từ dạng cũ (content/<slug>/<collection>.json, item nằm trong mảng của buổi)
// sang thư viện item + danh sách buổi. Chạy một lần, và dùng lại để "nhận" một buổi vừa import.
//
//   node scripts/migrate-content.mjs --dry        kiểm tra, không ghi gì
//   node scripts/migrate-content.mjs              chuyển mọi buổi chưa có content/days/<slug>.json
//   node scripts/migrate-content.mjs day-30       chuyển một buổi
//
// An toàn: với mỗi buổi, dựng lại từ thư viện + danh sách rồi SO SÁNH với file cũ; khác một chữ thì
// dừng, không ghi. Buổi đã có manifest thì bỏ qua (không đè lên thứ bạn đã sắp xếp lại).

import { existsSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { COLLECTIONS, buildDayFiles, libraryDir, manifestFile, readDayIndex, readJson, viewDir, writeJson, writeView } from './lib/content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const only = args.find((a) => !a.startsWith('--'));
const slugs = only ? [only] : readDayIndex(ROOT);

let moved = 0;
for (const slug of slugs) {
  if (existsSync(manifestFile(ROOT, slug))) { console.log(`= ${slug}: đã có manifest, bỏ qua`); continue; }
  const dir = viewDir(ROOT, slug);
  if (!existsSync(path.join(dir, 'day.json'))) { console.log(`! ${slug}: không có content/${slug}/day.json`); continue; }

  const day = readJson(path.join(dir, 'day.json'));
  const original = { day };
  const sections = {};
  const libraryFiles = [];
  for (const collection of day.collections) {
    const file = path.join(dir, `${collection}.json`);
    if (!existsSync(file)) continue;
    const data = readJson(file);
    original[collection] = data;
    const { items, day: _day, ...header } = data;
    sections[collection] = { ...(header.title ? { title: header.title } : {}), items: items.map((i) => i.id) };
    libraryFiles.push([path.join(libraryDir(ROOT), collection, `${slug}.json`), { ...data }]);
  }
  const { collections: _c, ...info } = day;
  const manifest = { ...info, sections };

  // Dựng lại từ đúng thứ sắp ghi ra và so với file cũ.
  const lib = new Map(COLLECTIONS.map((c) => [c, new Map()]));
  for (const [file, data] of libraryFiles) for (const item of data.items) lib.get(data.collection).set(item.id, { item, file });
  const rebuilt = buildDayFiles(lib, manifest);
  const strip = (files) => JSON.parse(JSON.stringify(files, (k, v) => (k === 'voiceGeneration' ? undefined : v)));
  assert.deepEqual(strip(rebuilt), strip(original), `${slug}: dựng lại khác bản gốc`);

  const counts = Object.entries(sections).map(([c, s]) => `${c} ${s.items.length}`).join(', ');
  console.log(`${dry ? '(dry) ' : ''}✓ ${slug}: ${counts}`);
  if (dry) continue;
  for (const [file, data] of libraryFiles) { const { items, ...header } = data; writeJson(file, { ...header, items }); }
  writeJson(manifestFile(ROOT, slug), manifest);
  writeView(ROOT, slug, rebuilt);
  moved += 1;
}
console.log(dry ? '(--dry: chưa ghi gì)' : `✓ đã chuyển ${moved} buổi sang thư viện`);
