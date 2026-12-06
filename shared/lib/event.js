// Lễ hội nào đang chạy. Giá trị THẬT lấy từ Firestore `meta/theme`, đổi ở Dev zone
// (/dev) — không phải sửa code. `DEFAULT_EVENT` chỉ là giá trị dự phòng khi chưa ai chọn
// hoặc chưa đọc được Firestore. `null` = tắt hẳn, mọi thứ về theme gốc.
//
// Đây là quyết định của người vận hành, không phải công tắc cho người học: một app học
// TOEIC không cần bắt người dùng chọn xem có muốn xem đèn lồng hay không. Server đọc giá
// trị rồi dựng cả trang theo nó, client nhận lại đúng giá trị đó qua EventProvider — nên
// vẫn không hydration mismatch và không chớp màu lúc tải.
export const DEFAULT_EVENT = 'ha-giang';

// Các lựa chọn của Dev zone. `null` là "không có sự kiện".
export const EVENTS = [
  { id: null, label: 'None' },
  { id: 'women-day', label: 'Vietnamese Women’s Day' },
  { id: 'ha-giang', label: 'Hà Giang' },
  { id: 'mid-autumn', label: 'Mid-Autumn Festival' },
];

/** Giá trị hợp lệ của một sự kiện: id có trong EVENTS, hoặc null. */
export const isEventId = (value) => EVENTS.some((event) => event.id === value);

/** Tên dùng trong đường dẫn: id của sự kiện, hoặc 'none' khi không có sự kiện. */
export const eventKey = (id) => String(id ?? 'none');

/** Ngược lại với eventKey: trả về mục trong EVENTS, hoặc undefined nếu tên lạ. */
export const eventFromKey = (key) => EVENTS.find((event) => eventKey(event.id) === key);

// Màu thanh địa chỉ trên mobile phải khớp --bg, không thì nó lệch hẳn so với
// trang. `base` là giá trị gốc trong tokens.css (--slate-50 / --slate-950).
const THEME_COLOR = {
  base: { light: '#f6f8fb', dark: '#0d131d' },
  'mid-autumn': { light: '#fdf6ea', dark: '#150f1c' },
  'women-day': { light: '#fdf8f3', dark: '#1a1214' },
  'ha-giang': { light: '#f3f7f4', dark: '#0b1513' },
};

export function themeColorOf(eventId) {
  return THEME_COLOR[eventId] || THEME_COLOR.base;
}

// Lời chúc hiện ở đầu trang chủ. Sự kiện nào không có thì không hiện gì —
// Trung Thu cố tình không có, chỉ đổi màu và dựng cảnh.
const GREETING = {
  'women-day': {
    title: 'Happy Vietnamese Women’s Day · October 20',
    body: 'Wishing all women a wonderful day. A little studying is enough for today.',
  },
};

/** Trả về `null` chứ không phải `undefined` khi sự kiện không có lời chúc. */
export function greetingOf(eventId) {
  return GREETING[eventId] || null;
}
