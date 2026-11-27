import { clearSessionCookie } from '@/lib/auth';
import { jsonNoStore } from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  const res = jsonNoStore({ ok: true }, 200);
  clearSessionCookie(res);
  return res;
}
