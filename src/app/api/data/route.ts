import { ensureInitialized, fetchFullAppData } from '@/lib/db';
import { handleRouteError, jsonNoStore } from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    await ensureInitialized();
    const data = await fetchFullAppData();
    return jsonNoStore(data, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
