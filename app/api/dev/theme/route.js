import { NextResponse } from 'next/server';
import { isDevAuthorized } from '@/features/dev/session';
import { isEventId } from '@/shared/lib/event';
import { setActiveEvent } from '@/services/themeService';

export const runtime = 'nodejs';

export async function POST(request) {
  if (!(await isDevAuthorized())) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  const { event } = await request.json().catch(() => ({}));
  if (event === undefined || !isEventId(event)) {
    return NextResponse.json({ error: 'Unknown event.' }, { status: 400 });
  }

  try {
    await setActiveEvent(event);
  } catch (e) {
    console.error('[dev] không ghi được theme:', e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
  return NextResponse.json({ event });
}
