#!/usr/bin/env node
// Dựng lại content/<slug>/*.json (bản dựng) từ thư viện + danh sách buổi.
//
//   node scripts/build-content.mjs              mọi buổi có manifest trong content/days/
//   node scripts/build-content.mjs day-3        một buổi
//
// Bản dựng chỉ để đọc (test, validate-content, push-content). Sửa nội dung ở content/library/
// và content/days/ rồi chạy lại lệnh này — sửa trực tiếp content/<slug>/ sẽ bị ghi đè.

import path from 'node:path';
import { readdirSync } from 'node:fs';
import { buildDayFiles, readLibrary, readManifest, writeView } from './lib/content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const only = process.argv[2];
const lib = readLibrary(ROOT);
const slugs = only ? [only] : readdirSync(path.join(ROOT, 'content', 'days')).map((f) => f.replace(/\.json$/, ''));

for (const slug of slugs) writeView(ROOT, slug, buildDayFiles(lib, readManifest(ROOT, slug)));
console.log(`✓ đã dựng ${slugs.length} buổi từ content/library/`);
