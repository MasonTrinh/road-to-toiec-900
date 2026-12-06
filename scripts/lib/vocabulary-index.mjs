// Chỉ mục từ vựng theo Phase cho Firestore `meta/vocabulary-{phase}` (xem services/vocabularyIndexService.js).
// Mỗi từ giữ đúng các trường game và danh sách từ cần; bỏ phần nặng (source, image, example…).
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { phaseOf } from '../../features/lesson/phases.js';

/** → Map<phase, word[]> cho các buổi trong `slugs`. Mỗi từ có thêm `day` (slug buổi chứa nó). */
export async function buildVocabularyIndex(root, slugs) {
  const byPhase = new Map();
  for (const slug of slugs) {
    const dir = path.join(root, 'content', slug);
    const file = path.join(dir, 'vocabulary.json');
    if (!existsSync(file) || !existsSync(path.join(dir, 'day.json'))) continue;
    const day = JSON.parse(await readFile(path.join(dir, 'day.json'), 'utf8'));
    const { items } = JSON.parse(await readFile(file, 'utf8'));
    const phase = phaseOf(day);
    const list = byPhase.get(phase) || [];
    for (const w of items) {
      list.push({
        id: w.id, day: slug, no: w.no, word: w.word, pos: w.pos ?? null, ipa: w.ipa ?? {},
        meaningVi: w.meaningVi ?? null, voice: w.voice ?? null, group: w.group ?? null,
      });
    }
    byPhase.set(phase, list);
  }
  return byPhase;
}
