'use client';

// Nội dung bài học cho giao diện: lấy dữ liệu thô từ services/contentService rồi
// lắp ráp thành bài học. File này KHÔNG biết Firebase.
//
// Nội dung CHỈ đọc từ Firestore. Cố ý không có bản bundle trong app hay trong
// git: bundle sẽ phơi toàn bộ nội dung (đáp án, lời thoại, đề) cho bất kỳ ai tải
// JS về. Chưa cấu hình Firebase hoặc mất mạng thì không có buổi nào hiện ra.
//
// Ảnh và audio KHÔNG nằm ở đây — chúng ở CDN (Hugging Face), JSON chỉ giữ URL.

import { fetchDayFiles, listDayMeta } from '@/services/contentService';
import { assemble } from './schema';
import { englishMetadata } from '@/shared/lib/englishLabels';

const COLLECTIONS = [
  'grammar',
  'theory',
  'vocabulary',
  'listening',
  'quiz',
  'exercises',
];

/**
 * Một buổi học đầy đủ. Firestore lưu mỗi collection là một document trong
 * `days/<slug>/collections/` — nhìn ở console là hiểu ngay đang có gì.
 */
const dayCache = new Map();
export function fetchDay(slug) {
  // Mở lại một buổi trong cùng phiên thì không đọc lại Firestore (nội dung ai cũng như nhau).
  if (!dayCache.has(slug)) {
    const request = fetchDayFiles(slug, COLLECTIONS)
      .then((files) => (files ? assemble(slug, files) : null))
      .then((day) => {
        if (!day) dayCache.delete(slug); // rỗng hoặc lỗi thì lần sau thử lại
        return day;
      })
      .catch((e) => {
        dayCache.delete(slug);
        throw e;
      });
    dayCache.set(slug, request);
  }
  return dayCache.get(slug);
}

/**
 * Danh sách buổi RÚT GỌN cho drawer: slug, số, tiêu đề, và buổi đó có những
 * collection nào — đủ để dựng cây điều hướng.
 *
 * Cố ý KHÔNG tải nội dung: drawer nằm ở mọi trang, mà fetchDay kéo về cả từ
 * vựng lẫn bài nghe của từng buổi. Mười buổi là mười lần tải thừa mỗi lần mở
 * trang, chỉ để vẽ mấy dòng chữ.
 *
 * Trang chủ (tab Phase, các con số) và drawer cùng cần danh sách này, nên gọi một lần
 * rồi dùng chung — không thì mỗi lần mở trang đọc mọi doc `days` hai lượt. Kết quả
 * rỗng hoặc lỗi thì KHÔNG nhớ, để lần sau thử lại.
 */
let indexRequest = null;
export function fetchDayIndex() {
  if (!indexRequest) {
    indexRequest = loadDayIndex()
      .then((list) => {
        if (!list.length) indexRequest = null;
        return list;
      })
      .catch((e) => {
        indexRequest = null;
        throw e;
      });
  }
  return indexRequest;
}

async function loadDayIndex() {
  return (await listDayMeta())
    .map((doc) => englishMetadata(doc))
    .map(({ slug, no, title, subtitle, phase, exerciseLabel, collections, counts }) => ({
      slug, no, title, subtitle, phase, exerciseLabel, collections: collections || [], counts: counts || {},
    }))
    .sort((a, b) => (a.no || 0) - (b.no || 0));
}
