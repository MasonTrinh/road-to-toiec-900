import '@/app/globals.css';
import { notFound } from 'next/navigation';
import { SiteDocument } from '@/features/navigation/SiteDocument';
import { eventFromKey } from '@/shared/lib/event';

// Bản xem thử của Dev zone: ĐÚNG app thật, chỉ ép sự kiện theo đường dẫn
// (/preview/ha-giang, /preview/none…) để thấy nền và bố cục của từng theme trước khi
// lưu. Không đọc hay ghi gì của Firestore `meta/theme`.
export const metadata = { title: 'Theme preview', robots: { index: false, follow: false } };

export default async function PreviewLayout({ children, params }) {
  const found = eventFromKey((await params).event);
  if (!found) notFound();
  return <SiteDocument event={found.id}>{children}</SiteDocument>;
}
