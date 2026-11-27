import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { ensureInitialized, fetchFullAppData } from '@/lib/db';
import { handleRouteError, jsonNoStore } from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const data = await fetchFullAppData();
    return jsonNoStore(data, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
