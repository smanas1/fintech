import { ensureInitialized, generateId, getDbClient, type RecordItem } from './_lib/db';
import {
  getQueryParam,
  handleApiError,
  handleOptions,
  HttpError,
  methodNotAllowed,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http';

interface CreateRecordBody {
  name?: unknown;
}

interface UpdateRecordBody {
  id?: unknown;
  name?: unknown;
  archived?: unknown;
}

interface DeleteRecordBody {
  id?: unknown;
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (handleOptions(req, res)) return;

  try {
    await ensureInitialized();
    const client = getDbClient();

    if (req.method === 'POST') {
      const body = await readJsonBody<CreateRecordBody>(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name) {
        throw new HttpError(400, 'Record name is required');
      }

      const id = generateId('rec');
      const createdAt = new Date().toISOString();

      await client.execute({
        sql: 'INSERT INTO records (id, name, created_at, archived) VALUES (?, ?, ?, ?)',
        args: [id, name, createdAt, 0],
      });

      const created: RecordItem = {
        id,
        name,
        createdAt,
        archived: false,
        transactions: [],
      };
      sendJson(res, 201, created);
      return;
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody<UpdateRecordBody>(req);
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id) {
        throw new HttpError(400, 'Record id is required');
      }

      const updates: string[] = [];
      const args: Array<string | number> = [];

      if (body.name !== undefined) {
        if (typeof body.name !== 'string' || !body.name.trim()) {
          throw new HttpError(400, 'Record name must be a non-empty string');
        }
        updates.push('name = ?');
        args.push(body.name.trim());
      }

      if (body.archived !== undefined) {
        if (typeof body.archived !== 'boolean') {
          throw new HttpError(400, 'archived must be a boolean');
        }
        updates.push('archived = ?');
        args.push(body.archived ? 1 : 0);
      }

      if (updates.length === 0) {
        throw new HttpError(400, 'No fields provided to update');
      }

      args.push(id);
      const result = await client.execute({
        sql: `UPDATE records SET ${updates.join(', ')} WHERE id = ?`,
        args,
      });

      if (result.rowsAffected === 0) {
        throw new HttpError(404, 'Record not found');
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'DELETE') {
      let id = getQueryParam(req, 'id')?.trim() ?? '';
      if (!id) {
        const body = await readJsonBody<DeleteRecordBody>(req);
        id = typeof body.id === 'string' ? body.id.trim() : '';
      }
      if (!id) {
        throw new HttpError(400, 'Record id is required');
      }

      const results = await client.batch(
        [
          'PRAGMA foreign_keys = ON',
          { sql: 'DELETE FROM transactions WHERE record_id = ?', args: [id] },
          { sql: 'DELETE FROM records WHERE id = ?', args: [id] },
        ],
        'write'
      );

      if (results[2].rowsAffected === 0) {
        throw new HttpError(404, 'Record not found');
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    methodNotAllowed(res, ['POST', 'PATCH', 'DELETE']);
  } catch (err) {
    handleApiError(res, err);
  }
}
