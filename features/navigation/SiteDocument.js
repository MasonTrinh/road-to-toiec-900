// Tài liệu HTML của app chính: ngôn ngữ, bảng màu, sự kiện, các provider và khung điều
// hướng. Dùng chung cho trang thật (app/(site)) và trang xem thử theme (app/(preview)) —
// hai nơi này chỉ khác nhau ở chỗ sự kiện lấy từ đâu, nên khung dựng ở MỘT chỗ để bản xem
// thử luôn đúng là thứ người dùng sẽ thấy.
import { cookies } from 'next/headers';
import { PALETTE_COOKIE, paletteOf } from '@/features/appearance/palettes';
import { LanguageProvider } from '@/features/language/LanguageProvider';
import { LANGUAGE_COOKIE, languageOf } from '@/features/language/translate';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CustomerProvider } from '@/features/customer/CustomerProvider';
import { ProgressProvider } from '@/features/progress/ProgressProvider';
import { AppShell } from '@/features/navigation/AppShell';
import { EventProvider } from '@/shared/lib/EventProvider';

export async function SiteDocument({ event, children }) {
  const preferences = await cookies();
  const locale = languageOf(preferences.get(LANGUAGE_COOKIE)?.value);
  const palette = paletteOf(preferences.get(PALETTE_COOKIE)?.value);

  return (
    <html lang={locale} data-palette={palette} data-event={event || undefined}>
      <body>
        <EventProvider event={event}>
          <LanguageProvider initialLocale={locale}>
            <AuthProvider>
              <ProgressProvider>
                <CustomerProvider>
                  <AppShell initialPalette={palette}>{children}</AppShell>
                </CustomerProvider>
              </ProgressProvider>
            </AuthProvider>
          </LanguageProvider>
        </EventProvider>
      </body>
    </html>
  );
}
