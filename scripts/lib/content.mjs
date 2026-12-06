// NỘI DUNG GỐC = thư viện item + danh sách buổi. Đọc, ráp và kiểm tra ở một chỗ.
//
//   content/library/<collection>/<file>.json   mỗi file là { collection, items:[...] } — item độc lập,
//                                              id cố định. Tên file chỉ là nơi cất, KHÔNG gắn với buổi.
//   content/days/<slug>.json                   một buổi: thông tin + `sections`, mỗi section là danh sách
//                                              id có thứ tự → đảo thứ tự / chuyển item sang buổi khác
//                                              chỉ là sửa mảng này.
//   content/days.json                          thứ tự các buổi { days: [slug…] }
//   content/<slug>/*.json                      BẢN DỰNG (do build-content sinh ra, đừng sửa tay): đúng hình
//                                              dạng cũ của một buổi, cho test/validate và `assemble`.
//
// Không import gì ngoài node: dùng được từ mọi script.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const SCHEMA_VERSION = 1;
export const COLLECTIONS = ['grammar', 'theory', 'vocabulary', 'listening', 'quiz', 'exercises', 'translation', 'pictures'];

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, data) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
};

export const libraryDir = (root) => path.join(root, 'content', 'library');
export const manifestFile = (root, slug) => path.join(root, 'content', 'days', `${slug}.json`);
export const viewDir = (root, slug) => path.join(root, 'content', slug);

/** Danh sách buổi theo thứ tự trong content/days.json. */
export const readDayIndex = (root) => readJson(path.join(root, 'content', 'days.json')).days;

/**
 * Cả thư viện: Map<collection, Map<id, { item, file }>>. `file` là nơi item đang nằm, để script ghi
 * (transcribe, voice-vocab…) sửa đúng chỗ. Id trùng trong cùng collection là lỗi.
 */
export function readLibrary(root) {
  const lib = new Map();
  const dir = libraryDir(root);
  if (!existsSync(dir)) return lib;
  for (const collection of readdirSync(dir)) {
    const items = new Map();
    for (const name of readdirSync(path.join(dir, collection)).filter((f) => f.endsWith('.json')).sort()) {
      const file = path.join(dir, collection, name);
      for (const item of readJson(file).items) {
        if (items.has(item.id)) throw new Error(`id trùng trong ${collection}: ${item.id} (${items.get(item.id).file} và ${file})`);
        items.set(item.id, { item, file });
      }
    }
    lib.set(collection, items);
  }
  return lib;
}

export const readManifest = (root, slug) => readJson(manifestFile(root, slug));

/**
 * Ráp các file collection của một buổi từ thư viện + danh sách: đúng hình dạng cũ
 * `{ day, <collection>: { collection, day, title, schemaVersion, items } }` mà `assemble` đang nhận.
 */
export function buildDayFiles(lib, manifest) {
  const { sections = {}, ...info } = manifest;
  const collections = Object.keys(sections);
  const files = { day: { ...info, collections } };
  for (const collection of collections) {
    const { title, items: ids } = sections[collection];
    const pool = lib.get(collection);
    const items = ids.map((id) => {
      const hit = pool?.get(id);
      if (!hit) throw new Error(`${manifest.slug}: ${collection} "${id}" không có trong thư viện`);
      return hit.item;
    });
    files[collection] = { collection, day: manifest.slug, ...(title ? { title } : {}), schemaVersion: SCHEMA_VERSION, items };
  }
  return files;
}

/** Bản dựng ra đĩa: content/<slug>/day.json + <collection>.json — cho test/validate đọc. */
export function writeView(root, slug, files) {
  const dir = viewDir(root, slug);
  const { day, ...collections } = files;
  writeJson(path.join(dir, 'day.json'), day);
  for (const [name, data] of Object.entries(collections)) writeJson(path.join(dir, `${name}.json`), data);
}

/** Bundle một buổi cho app: chính là `files`, ráp sẵn, thêm dấu vết nguồn. */
export function buildBundle(files, builtAt = new Date().toISOString()) {
  return { ...files, builtAt };
}

export { readJson, writeJson };
