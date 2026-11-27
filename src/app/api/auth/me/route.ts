import { NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { ensureInitialized } from '@/lib/db';
import { handleRouteError, jsonNoStore } from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    await ensureInitialized();
    const user = await getSessionFromRequest(req);
    return jsonNoStore({ authenticated: Boolean(user), user }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
