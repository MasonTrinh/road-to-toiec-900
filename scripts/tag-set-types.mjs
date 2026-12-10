// Ghi trường `type` (và `relatedPart` nếu có) vào từng bộ nghe / bộ bài tập trong
// content/, theo shared/constants/toeic. Chạy lại được nhiều lần (idempotent).
//
//   node scripts/tag-set-types.mjs          # ghi
//   node scripts/tag-set-types.mjs --dry    # chỉ đếm
//
// `type` là 'part-1'…'part-7' hoặc một practice type (xem practiceTypes.js). Bộ nào
// suy không ra thì để nguyên và in ra — KHÔNG đoán.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FAMILY, classifySet } from '../shared/constants/toeic/index.js';

const dry = process.argv.includes('--dry');
const counts = new Map();
const unknown = [];
let changed = 0;

// Sửa thẳng ở thư viện (content/library/), không phải bản dựng content/<slug>/.
for (const collection of ['listening', 'exercises']) {
  const libDir = `content/library/${collection}`;
  if (!existsSync(libDir)) continue;
  for (const name of readdirSync(libDir).filter((f) => f.endsWith('.json'))) {
    const dir = name.replace(/.json$/, '');
    const file = `${libDir}/${name}`;
    const raw = readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    let touched = false;
    for (const set of data.items) {
      const c = classifySet(set, collection);
      counts.set(c.type, (counts.get(c.type) || 0) + 1);
      if (c.family === FAMILY.UNKNOWN) { unknown.push(`${dir}/${collection}/${set.code || set.id}`); continue; }
      const relatedPart = c.family === FAMILY.PRACTICE && c.relatedPart ? c.relatedPart : undefined;
      if (set.type !== c.type || set.relatedPart !== relatedPart) {
        set.type = c.type;
        if (relatedPart) set.relatedPart = relatedPart; else delete set.relatedPart;
        touched = true;
      }
    }
    if (touched) {
      changed += 1;
      if (!dry) writeFileSync(file, JSON.stringify(data, null, 2) + (raw.endsWith('\n') ? '\n' : ''));
    }
  }
}
console.log([...counts].sort().map(([k, v]) => `${k}:${v}`).join(' '));
console.log(`${dry ? '(dry) ' : ''}${changed} file đổi${unknown.length ? `, chưa phân loại: ${unknown.join(', ')}` : ''}`);
