import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { ensureInitialized, generateId, getDbClient } from '@/lib/db';
import {
  handleRouteError,
  HttpError,
  jsonNoStore,
  parsePositiveAmount,
  readJsonObject,
} from '@/lib/api-http';
import type {
  HaolatEntry,
  HaolatEntryKind,
  HaolatPerson,
} from '@/types/hishab';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const client = getDbClient();
    const body = await readJsonObject<CreateHaolatBody>(req);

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

      return jsonNoStore(
        {
          personId,
          merged: true,
          entry,
        },
        200
      );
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

    return jsonNoStore(
      {
        personId,
        merged: false,
        person,
        entry,
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const client = getDbClient();
    const body = await readJsonObject<UpdateHaolatBody>(req);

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

    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const client = getDbClient();

    let id = req.nextUrl.searchParams.get('id')?.trim() ?? '';
    if (!id) {
      const body = await readJsonObject<DeleteHaolatBody>(req);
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

    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
