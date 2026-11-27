import {
  ensureInitialized,
  generateId,
  getDbClient,
  type HaolatEntry,
  type HaolatEntryKind,
  type HaolatPerson,
} from './_lib/db';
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

const VALID_KINDS: ReadonlySet<HaolatEntryKind> = new Set([
  'lent',
  'borrowed',
  'received_payback',
  'paid_payback',
]);

interface CreateHaolatBody {
  personName?: unknown;
  kind?: unknown;
  amount?: unknown;
  date?: unknown;
  note?: unknown;
}

interface UpdateHaolatBody {
  id?: unknown;
  personName?: unknown;
  archived?: unknown;
}

interface DeleteHaolatBody {
  id?: unknown;
}

function isValidKind(val: unknown): val is HaolatEntryKind {
  return typeof val === 'string' && VALID_KINDS.has(val as HaolatEntryKind);
}

function parsePositiveAmount(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, 'amount must be a positive number');
  }
  return num;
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
      const body = await readJsonBody<CreateHaolatBody>(req);
      const personName =
        typeof body.personName === 'string' ? body.personName.trim() : '';
      if (!personName) {
        throw new HttpError(400, 'personName is required');
      }
      if (!isValidKind(body.kind)) {
        throw new HttpError(400, 'Invalid haolat entry kind');
      }
      const amount = parsePositiveAmount(body.amount);
      const date = typeof body.date === 'string' ? body.date.trim() : '';
      if (!date) {
        throw new HttpError(400, 'date is required');
      }
      const note = typeof body.note === 'string' ? body.note.trim() : '';

      const existingRes = await client.execute({
        sql: 'SELECT id FROM haolats WHERE archived = 0 AND LOWER(TRIM(person_name)) = LOWER(?) LIMIT 1',
        args: [personName],
      });

      const entryId = generateId('he');

      if (existingRes.rows.length > 0) {
        const personId = String(existingRes.rows[0].id);
        await client.execute({
          sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
          args: [entryId, personId, body.kind, amount, date, note],
        });

        const entry: HaolatEntry = {
          id: entryId,
          personId,
          kind: body.kind,
          amount,
          date,
          note,
        };

        sendJson(res, 200, {
          personId,
          merged: true,
          entry,
        });
        return;
      }

      const personId = generateId('hao');
      const createdAt = new Date().toISOString();

      await client.batch(
        [
          'PRAGMA foreign_keys = ON',
          {
            sql: 'INSERT INTO haolats (id, person_name, archived, created_at) VALUES (?, ?, ?, ?)',
            args: [personId, personName, 0, createdAt],
          },
          {
            sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
            args: [entryId, personId, body.kind, amount, date, note],
          },
        ],
        'write'
      );

      const entry: HaolatEntry = {
        id: entryId,
        personId,
        kind: body.kind,
        amount,
        date,
        note,
      };
      const person: HaolatPerson = {
        id: personId,
        personName,
        archived: false,
        createdAt,
        entries: [entry],
      };

      sendJson(res, 201, {
        personId,
        merged: false,
        person,
        entry,
      });
      return;
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody<UpdateHaolatBody>(req);
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id) {
        throw new HttpError(400, 'Haolat person id is required');
      }

      const updates: string[] = [];
      const args: Array<string | number> = [];

      if (body.personName !== undefined) {
        if (typeof body.personName !== 'string' || !body.personName.trim()) {
          throw new HttpError(400, 'personName must be a non-empty string');
        }
        updates.push('person_name = ?');
        args.push(body.personName.trim());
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
        sql: `UPDATE haolats SET ${updates.join(', ')} WHERE id = ?`,
        args,
      });

      if (result.rowsAffected === 0) {
        throw new HttpError(404, 'Haolat person not found');
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'DELETE') {
      let id = getQueryParam(req, 'id')?.trim() ?? '';
      if (!id) {
        const body = await readJsonBody<DeleteHaolatBody>(req);
        id = typeof body.id === 'string' ? body.id.trim() : '';
      }
      if (!id) {
        throw new HttpError(400, 'Haolat person id is required');
      }

      const results = await client.batch(
        [
          'PRAGMA foreign_keys = ON',
          { sql: 'DELETE FROM haolat_entries WHERE person_id = ?', args: [id] },
          { sql: 'DELETE FROM haolats WHERE id = ?', args: [id] },
        ],
        'write'
      );

      if (results[2].rowsAffected === 0) {
        throw new HttpError(404, 'Haolat person not found');
      }

      sendJson(res, 200, { ok: true });
      return;
    }

    methodNotAllowed(res, ['POST', 'PATCH', 'DELETE']);
  } catch (err) {
    handleApiError(res, err);
  }
}
