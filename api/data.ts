import { ensureInitialized, fetchFullAppData } from './_lib/db';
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
    await ensureInitialized();
    const data = await fetchFullAppData();
    sendJson(res, 200, data);
  } catch (err) {
    handleApiError(res, err);
  }
}
