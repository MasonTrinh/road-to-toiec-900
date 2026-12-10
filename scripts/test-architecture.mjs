// Ranh giới tầng dữ liệu: chỉ services/ được nói chuyện với Firebase.
//   npm run test:architecture
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const full = path.join(dir, name);
  if (statSync(full).isDirectory()) return walk(full);
  return /\.(js|jsx|mjs)$/.test(name) ? [full] : [];
});

const problems = [];
for (const dir of ['app', 'features', 'shared', 'lib']) {
  let files = [];
  try { files = walk(path.join(ROOT, dir)); } catch { continue; }
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    if (/from\s+['"]firebase\//.test(text)) problems.push(`${rel}: import 'firebase/*' ngoài services/`);
    // Client Firebase (db/auth) là đồ nội bộ của services/. Chỉ cờ isConfigured được phép ra ngoài.
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]@\/services\/firebase['"]/g)) {
      const names = m[1].split(',').map((n) => n.trim()).filter(Boolean);
      if (names.some((n) => n !== 'isConfigured')) problems.push(`${rel}: import ${names.join(', ')} từ services/firebase — dùng một *Service`);
    }
  }
}
assert.deepEqual(problems, [], `Vi phạm ranh giới services/:\n${problems.join('\n')}`);
console.log('✓ chỉ services/ import firebase; features/ không đụng db() hay auth()');
