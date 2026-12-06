'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/shared/ui/atoms/Button';
import { Notice } from '@/shared/ui/atoms/Notice';

/** Form mật khẩu của Dev zone. Đúng mật khẩu thì server đặt cookie phiên (nhớ 30 ngày), rồi tải lại trang. */
export function DevLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/dev/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) return router.refresh();
      setError((await res.json().catch(() => ({}))).error || 'Could not sign in.');
    } catch {
      setError('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="dev-page">
      <form className="dev-card stack dev-login" onSubmit={submit}>
        <h1>Dev zone</h1>
        <label className="dev-field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus required />
        </label>
        {error && <Notice>{error}</Notice>}
        <Button variant="primary" type="submit" disabled={busy || !password}>{busy ? 'Checking…' : 'Enter'}</Button>
      </form>
    </main>
  );
}
