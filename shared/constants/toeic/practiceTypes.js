// Những bài tập trong app KHÔNG phải là một Part của đề TOEIC. Mỗi loại có type
// riêng, mang đúng nghĩa của nó, để không ai phải nhét chúng vào "Part n" cho đủ chỗ.
//
// Phân biệt với parts.js: một bộ Part 3 làm trắc nghiệm vẫn là Part 3 (kể cả khi
// lấy từ bài giảng trên lớp). Còn "nghe rồi chép lại" là một KỸ NĂNG luyện tập —
// đề thật không bao giờ hỏi như vậy — nên nó là type riêng, chỉ ghi lại nó luyện
// cho Part nào (`relatedPart`).
//
// Không React, không import — chạy thẳng bằng node.

export const PRACTICE_TYPES = Object.freeze({
  // Nghe rồi chép lại nguyên văn. Dùng audio kiểu Part 1–4 nhưng không có câu hỏi
  // hay phương án: chấm theo chữ, không chấm theo đáp án A–D.
  'listening-dictation': {
    key: 'listening-dictation',
    family: 'skill-drill',
    label: 'Listening dictation',
    labelVi: 'Nghe chép lại',
    skill: 'listening',
    scoring: 'text-diff',
    hasChoices: false,
    relatesToPart: true, // luyện cho Part nào thì `relatedPart` ghi Part đó
  },

  // Nghe từng từ/cụm từ rồi gõ lại — luyện chính tả từ vựng, không gắn Part nào.
  'vocabulary-dictation': {
    key: 'vocabulary-dictation',
    family: 'skill-drill',
    label: 'Vocabulary dictation',
    labelVi: 'Chép chính tả từ vựng',
    skill: 'vocabulary',
    scoring: 'text-diff',
    hasChoices: false,
    relatesToPart: false,
  },

  // Bộ nghe ở các buổi đầu (Practice / Homework) chưa ghi nhận Part. KHÔNG đoán:
  // nội dung là Part 1–2 nhưng không có số Part trong dữ liệu gốc, nên để một type
  // riêng cho đến khi ai đó gán đúng Part.
  'legacy-listening': {
    key: 'legacy-listening',
    family: 'unclassified',
    label: 'Class listening (Part not recorded)',
    labelVi: 'Nghe trên lớp (chưa ghi Part)',
    skill: 'listening',
    scoring: 'mixed', // tuỳ bộ: trắc nghiệm hoặc chép lại
    hasChoices: null,
    relatesToPart: false,
  },

  // Trắc nghiệm ngữ pháp theo chủ điểm (thì, bị động, điều kiện…). Hình thức giống
  // Part 5 nhưng được nhóm theo chủ điểm học trên lớp chứ không theo đề thi.
  'grammar-drill': {
    key: 'grammar-drill',
    family: 'skill-drill',
    label: 'Grammar drill',
    labelVi: 'Luyện ngữ pháp theo chủ điểm',
    skill: 'grammar',
    scoring: 'choice',
    hasChoices: true,
    relatesToPart: false,
  },

  // Viết lại câu (chủ động ↔ bị động). Đề TOEIC không có dạng tự luận này.
  'sentence-rewrite': {
    key: 'sentence-rewrite',
    family: 'skill-drill',
    label: 'Sentence rewrite',
    labelVi: 'Viết lại câu',
    skill: 'grammar',
    scoring: 'self-check',
    hasChoices: false,
    relatesToPart: false,
  },
});

export const PRACTICE_TYPE_KEYS = Object.freeze(Object.keys(PRACTICE_TYPES));

export const getPracticeType = (key) => PRACTICE_TYPES[key] ?? null;
