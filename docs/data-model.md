# Mô hình dữ liệu — Road to TOEIC 900

Tóm tắt một dòng: **nội dung là các item độc lập, mỗi buổi chỉ là một danh sách có thứ tự; app đọc một bản đóng gói cho mỗi buổi; tiến độ gắn với người học + item, không gắn với buổi.**

## 1. Nội dung (cùng đọc, chỉ script ghi)

Nguồn gốc nằm ở máy: `content/library/*` (item) + `content/days/*` (danh sách có thứ tự). `content/` bị gitignore vì có bản quyền — **phải tự sao lưu** (`npm run backup`).

| Firestore | Là gì | Ai đọc |
|---|---|---|
| `vocabulary/{id}` `theory/{id}` `listening/{id}` `exercises/{id}` `grammar/{id}` `quiz/{id}` | Mỗi item một doc, không biết mình thuộc buổi nào | Chỉ để xem/truy vấn, app không đọc |
| `manifests/{slug}` | Danh sách id có thứ tự của một buổi (đổi thứ tự lý thuyết = sửa ở đây) | Script |
| `bundles/{slug}` | Cả buổi đã ráp sẵn (≤ ~424 KB) | **App: 1 lần đọc / buổi** |
| `days/{slug}` | Thông tin nhẹ + số lượng, dùng cho trang chủ | App |
| `meta/vocabulary-{phase}` | Chỉ mục từ cả Phase (cho trang Vocabulary + game) | App |
| `meta/vocabulary-phase` | Bảng `{wordId: phase}` để biết cần tải Phase nào | App |
| `exam/{form}` | Mỗi đề thi 200 câu một doc | App |

Bundle là **bản dẫn xuất**: đổi item/danh sách → `npm run push-content` dựng lại. Không bao giờ sửa tay.

Vì sao có bundle: đọc rời từng item thì một buổi tốn 40–307 lượt đọc, trang chủ Phase 1 tới ~1.056; gói lại còn 1 lượt/buổi. Gói free 50k lượt đọc/ngày là giới hạn cứng.

## 2. Tiến độ (riêng từng người, khoá theo item)

```
progress/{uid}/vocabulary/{wordId}  { status?, statusAt?, star?, starAt?, updatedAt, syncedAt }
progress/{uid}/answers/{questionId} { picked, correct, tries, updatedAt, syncedAt }
progress/{uid}/dictation/{id}       { lines, updatedAt, syncedAt }
progress/{uid}/exams/{attemptId}    { startedAt, attempt, updatedAt, syncedAt }
```

- **Không có trường `day`**: chuyển một item sang buổi khác không mất tiến độ của ai.
- `updatedAt` = giờ máy (để quyết ai thắng khi gộp). `syncedAt` = giờ server (để máy khác chỉ kéo phần mới: `where syncedAt > cursor`).
- Không xoá: bỏ sao ghi `star:false`, học lại ghi `status:null` (bia mộ) để bản cũ không sống lại.
- Quy tắc: chỉ chính chủ **và đã đăng nhập Google** (token có email). Khách chỉ lưu `localStorage`, không chạm Firestore.

### Luật gộp (features/progress/merge.js)
Theo **từng mục**: mục nào có mốc `at` mới hơn thắng; hoà thì so JSON (đối xứng, đảo chiều ra kết quả y hệt). Riêng `listen.correct` dính (đã đúng thì giữ), `tries` lấy max.

### Đồng bộ (features/progress/engine.js + ProgressProvider.js)
1. `localStorage` là nguồn để vẽ UI — ghi ngay, chạy cả khi offline.
2. Đăng nhập: kéo doc mới hơn con trỏ (lần đầu: kéo hết), gộp, đẩy những mục máy này mới hơn/cloud chưa có.
3. Mỗi thay đổi đánh dấu *dirty*, gom 1,2 s rồi ghi theo lô; lỗi thì giữ dirty, thử lại khi có mạng/quay lại tab.
4. Đọc lỗi không bao giờ ghi đè cloud. Mỗi tài khoản có kho riêng (đổi chủ → xoá bản máy).

## 3. Con số

- Mở một buổi: 1 lượt đọc (≈ ≤ 424 KB). Trang chủ: 1 doc `days` mỗi buổi (nhẹ).
- Bấm sao/đánh dấu từ: ghi 1 doc nhỏ. Đồng bộ lại khi không có gì mới: 0 doc.
- Một người học đủ ~1.800 từ ≈ 1.800 doc tiến độ — vẫn rất nhỏ.

## 4. Quy trình vận hành

| Việc | Lệnh |
|---|---|
| Nhập buổi mới rồi đưa vào thư viện | `scripts/migrate-content.mjs` |
| Dựng lại bản xem `content/<slug>/*.json` | `node scripts/build-content.mjs` |
| Đẩy nội dung (item + manifest + bundle + chỉ mục) | `npm run push-content` |
| Sao lưu Firestore + `content/` | `node scripts/backup-firestore.mjs` |
| Chuyển tiến độ cũ sang dạng mới | `node scripts/migrate-progress.mjs [--dry] [--delete-old]` |

Cập nhật rules: phát hành qua Admin SDK (`firestore.rules`). Deploy web: commit có `[deploy]`.

## 5. Khi nhiều người dùng hơn
- Bundle + cache của trình duyệt giữ chi phí đọc theo số lượt mở buổi, không theo số item.
- Có thể bật persistent cache của Firestore để giảm đọc lặp (chưa bật).
- Bảng xếp hạng tính điểm ở client; muốn chống gian cần Cloud Function (chưa làm).
- Bundle gần trần 1 MiB của doc nếu một buổi phình to → tách audio/văn bản dài sang bundle thứ hai.
