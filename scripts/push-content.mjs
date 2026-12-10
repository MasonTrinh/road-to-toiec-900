#!/usr/bin/env node
// Đẩy nội dung lên Firestore. Nguồn: content/library/ (item) + content/days/ (danh sách buổi).
//
//   npm run push-content           đẩy mọi buổi trong content/days.json
//   npm run push-content day-2     đẩy một buổi
//   npm run push-content -- --dry  chỉ in ra sẽ ghi gì, không ghi thật
//
// Trên Firestore (xem services/paths.js):
//
//   vocabulary/{id} theory/{id} listening/{id} exercises/{id} grammar/{id} quiz/{id}
//                                   MỖI ITEM MỘT DOC — để xem, tìm, truy vấn xuyên buổi. App KHÔNG đọc.
//   manifests/{slug}                danh sách có thứ tự của buổi: { sections: { <collection>: { items: [id…] } } }
//   days/{slug}                     thông tin buổi + counts (trang chủ đọc cả bộ này, nên giữ nhẹ)
//   bundles/{slug}                  BẢN ĐÓNG GÓI cả buổi, ráp sẵn: app đọc đúng 1 doc này để mở buổi
//   meta/vocabulary-{phase}         chỉ mục từ vựng cả Phase cho game xuyên buổi
//   meta/vocabulary-phase           bảng { wordId: phase } để biết phải tải chỉ mục Phase nào
//   meta/days                       { days: [slug…] }
//   days/{slug}/collections/{name}  BẢN CŨ, vẫn ghi để bản web chưa deploy đọc được (bỏ bằng --no-legacy)
//
// Bundle và chỉ mục là thứ SINH RA từ item + danh sách: đừng sửa tay trên console, lần push sau sẽ ghi đè.
//
// Cần service account key ở .cache/firebase-admin.json (đã gitignore, TUYỆT ĐỐI không commit).

import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { buildBundle, buildDayFiles, readDayIndex, readJson, readLibrary, readManifest, writeView } from './lib/content.mjs';
import { buildVocabularyIndex } from './lib/vocabulary-index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const LIMIT = 900_000; // Firestore giới hạn 1 MB mỗi doc

const kb = (data) => `${(Buffer.byteLength(JSON.stringify(data)) / 1024).toFixed(0)} KB`;

// Số lượng của một buổi, ghi kèm vào `days/<slug>`: trang chủ cần tổng số từ và câu nghe của MỌI
// buổi mà không được tải nội dung của từng buổi.
const countQuestions = (c) => (c?.items || []).reduce((n, set) => n + (set.questions || []).length, 0);
const countsOf = (files) => ({
  vocabulary: (files.vocabulary?.items || []).length,
  listening: countQuestions(files.listening),
  exercises: countQuestions(files.exercises),
});

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const legacy = !args.includes('--no-legacy');
  const only = args.find((a) => !a.startsWith('--'));

  if (!dry && !existsSync(KEY_PATH)) {
    console.error(
      `Thiếu service account key: ${path.relative(ROOT, KEY_PATH)}\n\n` +
        'Lấy ở Firebase Console → Project settings → Service accounts →\n' +
        'Generate new private key, rồi lưu file JSON vào đúng đường dẫn trên.\n' +
        'File đó đã nằm trong .gitignore — đừng commit.',
    );
    process.exit(1);
  }

  const index = readDayIndex(ROOT);
  const slugs = only ? [only] : index;
  const lib = readLibrary(ROOT);

  if (!dry) initializeApp({ credential: cert(readJson(KEY_PATH)) });
  const store = dry ? null : getFirestore();
  const writer = store?.bulkWriter();
  const set = (ref, data) => { if (writer) writer.set(store.doc(ref), data); };

  let failed = false;
  for (const slug of slugs) {
    if (!existsSync(path.join(ROOT, 'content', 'days', `${slug}.json`))) {
      console.error(`✖ ${slug}: chưa có content/days/${slug}.json (chạy node scripts/migrate-content.mjs ${slug})`);
      failed = true;
      continue;
    }
    const manifest = readManifest(ROOT, slug);
    const files = buildDayFiles(lib, manifest);
    writeView(ROOT, slug, files); // bản dựng luôn khớp với thứ vừa đẩy
    const counts = countsOf(files);
    const { day } = files;

    console.log(`\n${slug}`);
    console.log(`  days/${slug}  ${JSON.stringify(counts)}`);
    set(`days/${slug}`, { ...day, counts });
    set(`manifests/${slug}`, { slug, sections: manifest.sections });

    let items = 0;
    for (const [collection, { items: ids }] of Object.entries(manifest.sections)) {
      for (const id of ids) set(`${collection}/${id}`, lib.get(collection).get(id).item);
      items += ids.length;
    }
    console.log(`  ${items} item riêng (vocabulary/…, theory/…, listening/…)`);

    const bundle = buildBundle(files);
    bundle.sourceHash = createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 12);
    if (Buffer.byteLength(JSON.stringify(bundle)) > LIMIT) {
      console.error(`  ✖ bundles/${slug} nặng ${kb(bundle)} — sát giới hạn 1 MB của Firestore`);
      failed = true;
      continue;
    }
    console.log(`  bundles/${slug}  (${kb(bundle)})`);
    set(`bundles/${slug}`, bundle);

    if (legacy) {
      for (const [name, data] of Object.entries(files)) {
        if (name === 'day') continue;
        set(`days/${slug}/collections/${name}`, data);
      }
      console.log('  days/…/collections/*  (bản cũ cho web chưa deploy)');
    }
  }

  // Chỉ mục từ theo Phase: dựng lại từ MỌI buổi của Phase đó, kể cả khi chỉ đẩy một buổi.
  const everySlug = Array.from(new Set([...index, ...(only ? [only] : [])]));
  const vocabIndex = await buildVocabularyIndex(ROOT, everySlug);
  const touched = only ? [...vocabIndex].filter(([, words]) => words.some((w) => w.day === only)) : [...vocabIndex];
  for (const [phase, words] of touched) {
    if (Buffer.byteLength(JSON.stringify(words)) > LIMIT) { console.error(`  ✖ meta/vocabulary-${phase} sát giới hạn 1 MB`); failed = true; continue; }
    console.log(`meta/vocabulary-${phase}  ← ${words.length} từ  (${kb(words)})`);
    set(`meta/vocabulary-${phase}`, { phase, words });
  }

  const phaseOfWord = {};
  for (const [phase, words] of vocabIndex) for (const w of words) phaseOfWord[w.id] = phase;
  console.log(`meta/vocabulary-phase  ← ${Object.keys(phaseOfWord).length} từ`);
  set('meta/vocabulary-phase', { phases: phaseOfWord });

  const list = only ? Array.from(new Set([...index, only])) : index;
  console.log(`\nmeta/days  ← [${list.join(', ')}]`);
  set('meta/days', { days: list });

  if (writer) await writer.close();
  if (failed) process.exitCode = 1;
  console.log(dry ? '\n(--dry: chưa ghi gì cả)' : failed ? '\n✖ đẩy xong nhưng có lỗi ở trên' : '\n✓ đã đẩy lên Firestore');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
