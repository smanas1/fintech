import { getDbClient } from './_lib/db';
import {
  handleApiError,
  handleOptions,
  methodNotAllowed,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http';

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (handleOptions(req, res)) return;

  if (req.method !== 'GET') {
    methodNotAllowed(res, ['GET']);
    return;
  }

  try {
    const client = getDbClient();
    await client.execute('SELECT 1');
    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleApiError(res, err);
  }
}
