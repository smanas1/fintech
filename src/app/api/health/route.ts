import { getDbClient } from '@/lib/db';
import { handleRouteError, jsonNoStore } from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const client = getDbClient();
    await client.execute('SELECT 1');
    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
