// Mọi đường dẫn Firestore của app, một chỗ duy nhất. Đổi cấu trúc DB thì sửa ở đây
// (và trong services/*), không phải đi tìm chuỗi rải khắp features/.
//
//   days/{slug}                         siêu dữ liệu một buổi (nhẹ: trang chủ đọc cả bộ)
//   bundles/{slug}                      cả buổi đã ráp sẵn — app đọc đúng doc này để mở một buổi
//   manifests/{slug}                    danh sách id có thứ tự của từng phần trong buổi
//   {vocabulary|theory|listening|exercises|grammar|quiz}/{id}   mỗi item một doc (app không đọc)
//   days/{slug}/collections/{name}      BẢN CŨ của bundle, giữ tới khi bản mới được deploy
//   exam/{form}                         một đề thi trọn vẹn
//   progress/{uid}/vocabulary/{wordId}  sao + trạng thái nhớ của MỘT từ (truy vấn xuyên buổi)
//   progress/{uid}/answers/{questionId} một câu nghe / ngữ pháp đã trả lời
//   progress/{uid}/exams/{attemptId}    một lượt thi đã nộp
//   progress/{uid}/days/{slug}          phần chỉ dùng trong buổi đó (chép chính tả)
//   meta/vocabulary-{phase}                  chỉ mục từ vựng của một Phase (cho game xuyên buổi)
//   customer/{uid}                      hồ sơ xếp hạng + tuỳ chọn (Phase, ngôn ngữ, màu)

export const paths = {
  day: (slug) => ['days', slug],
  dayCollections: (slug) => ['days', slug, 'collections'],
  bundle: (slug) => ['bundles', slug],
  days: () => ['days'],
  exams: () => ['exam'],
  progressDay: (uid, slug) => ['progress', uid, 'days', slug],
  progressVocabulary: (uid) => ['progress', uid, 'vocabulary'],
  progressVocabularyItem: (uid, id) => ['progress', uid, 'vocabulary', id],
  progressAnswers: (uid) => ['progress', uid, 'answers'],
  progressAnswer: (uid, id) => ['progress', uid, 'answers', id],
  progressExams: (uid) => ['progress', uid, 'exams'],
  progressExam: (uid, id) => ['progress', uid, 'exams', id],
  vocabularyIndex: (phase) => ['meta', `vocabulary-${phase}`],
  customers: () => ['customer'],
  customer: (uid) => ['customer', uid],
};
