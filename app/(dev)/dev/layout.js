import '@/app/globals.css';
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { LanguageProvider } from '@/features/language/LanguageProvider';
import { LANGUAGE_COOKIE, languageOf } from '@/features/language/translate';

// Dev zone có khung RIÊNG: không có menu bên trái, không có thanh trên, không có
// cảnh sự kiện phủ lên — đây là công cụ cho người vận hành, không phải một trang học.
export const metadata = { title: 'Dev zone', robots: { index: false, follow: false } };

export default async function DevLayout({ children }) {
  const preferences = await cookies();
  const locale = languageOf(preferences.get(LANGUAGE_COOKIE)?.value);
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);
  return (
    <html lang={locale} data-palette={palette}>
      <body>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
