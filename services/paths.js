// Mọi đường dẫn Firestore của app, một chỗ duy nhất. Đổi cấu trúc DB thì sửa ở đây
// (và trong services/*), không phải đi tìm chuỗi rải khắp features/.
//
//   days/{slug}                         siêu dữ liệu một buổi
//   days/{slug}/collections/{name}      từng phần nội dung của buổi
//   exam/{form}                         một đề thi trọn vẹn
//   progress/{uid}/days/{slug}          tiến độ của một người trong một buổi
//   customer/{uid}                      hồ sơ xếp hạng + tuỳ chọn (Phase, ngôn ngữ, màu)

export const paths = {
  day: (slug) => ['days', slug],
  dayCollections: (slug) => ['days', slug, 'collections'],
  days: () => ['days'],
  exams: () => ['exam'],
  progressDay: (uid, slug) => ['progress', uid, 'days', slug],
  customers: () => ['customer'],
  customer: (uid) => ['customer', uid],
};
