'use client';

// Nguồn nội dung của PHÒNG THI. Tách hẳn khỏi features/lesson/api.js vì đề thi
// không thuộc buổi nào — tầng kia xoay quanh `slug` của một buổi.
//
// CHỈ đọc từ Firestore: đề thi không được bundle trong app hay trong git, vì bundle
// phơi cả đề lẫn đáp án cho bất kỳ ai tải JS về.
//
// Mỗi document trong `exam/` là MỘT đề trọn vẹn, sắp theo số đề (`no`). Không
// có bảng khai đề riêng: đề nào gồm câu nào thì nằm ngay trong đề.

import { fetchExamDocs } from '@/services/contentService';
import { isCompleteForm } from './rules';

const SCHEMA_VERSION = 2;

/**
 * Bản cũ trên Firestore (đề rút từ bài tập buổi học, schemaVersion 1) bị BỎ
 * QUA chứ không làm hỏng cả phòng thi: còn sót một document cũ thì các đề mới
 * vẫn hiện.
 */
const usable = (forms) =>
  forms
    .filter((f) => f?.schemaVersion === SCHEMA_VERSION && isCompleteForm(f))
    .sort((a, b) => a.no - b.no);

/** Mọi đề đang có, theo thứ tự "Đề số 1, 2, 3…". */
export async function fetchExamForms() {
  try {
    return usable(await fetchExamDocs());
  } catch (e) {
    console.warn('[exam] không đọc được đề từ Firestore:', e.message);
    return [];
  }
}
