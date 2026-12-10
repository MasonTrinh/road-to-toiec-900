import '@/app/globals.css';
import { SiteDocument } from '@/features/navigation/SiteDocument';
import { themeColorOf } from '@/shared/lib/event';
import { getActiveEvent } from '@/services/themeService';

export const metadata = {
  title: 'Road to TOEIC 900',
  description: 'TOEIC listening and reading practice — theory, vocabulary, and listening drills',
};

// Màu thanh địa chỉ phải đi theo --bg của sự kiện đang chạy, không thì nó lệch
// hẳn so với trang trên điện thoại.
export async function generateViewport() {
  const themeColor = themeColorOf(await getActiveEvent());
  return {
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: themeColor.light },
      { media: '(prefers-color-scheme: dark)', color: themeColor.dark },
    ],
  };
}

export default async function SiteLayout({ children }) {
  return <SiteDocument event={await getActiveEvent()}>{children}</SiteDocument>;
}
