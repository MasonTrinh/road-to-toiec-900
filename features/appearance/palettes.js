export const PALETTE_COOKIE = 'toeic900-palette';
export const PALETTES = [
  { id: 'green', label: 'Leaf green', color: '#24754d', tint: '#eaf3ed' },
  { id: 'blue', label: 'Ocean blue', color: '#2866ad', tint: '#eaf1fb' },
  { id: 'violet', label: 'Soft violet', color: '#7250ac', tint: '#f1ecf9' },
  { id: 'rose', label: 'Warm rose', color: '#ad4568', tint: '#faedf1' },
  { id: 'amber', label: 'Golden amber', color: '#8a5712', tint: '#faf1df' },
];
export const paletteOf = (value) => PALETTES.some((palette) => palette.id === value) ? value : 'violet';

/** Đổi bảng màu ngay trên trang và nhớ vào cookie (server đọc để dựng trang đúng màu). */
export function applyPalette(id) {
  document.documentElement.dataset.palette = id;
  document.cookie = `${PALETTE_COOKIE}=${id};path=/;max-age=31536000;SameSite=Lax`;
}

// Chạy được cả lúc render phía server (không có `document`): khi đó trả undefined.
export const currentPalette = () => (typeof document === 'undefined' ? undefined : document.documentElement.dataset.palette);
