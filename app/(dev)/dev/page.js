import { DevLogin } from '@/features/dev/DevLogin';
import { DevPanel } from '@/features/dev/DevPanel';
import { devPassword, isDevAuthorized } from '@/features/dev/session';
import { getActiveEvent } from '@/services/themeService';

// Phụ thuộc cookie phiên nên luôn dựng theo từng request.
export const dynamic = 'force-dynamic';

export default async function DevPage() {
  // Chưa đặt DEV_ZONE_PASSWORD thì đóng hẳn, không có mật khẩu mặc định.
  if (!devPassword()) {
    return (
      <main className="dev-page">
        <div className="dev-card stack">
          <h1>Dev zone</h1>
          <p>Disabled. Set the DEV_ZONE_PASSWORD environment variable to turn it on.</p>
        </div>
      </main>
    );
  }
  if (!(await isDevAuthorized())) return <DevLogin />;
  return <DevPanel current={await getActiveEvent()} />;
}
