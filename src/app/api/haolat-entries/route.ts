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
import type { HaolatEntry, HaolatEntryKind } from '@/types/hishab';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const VALID_KINDS: ReadonlySet<HaolatEntryKind> = new Set([
  'lent',
  'borrowed',
  'received_payback',
  'paid_payback',
]);

interface CreateEntryBody {
  personId?: unknown;
  kind?: unknown;
  amount?: unknown;
  date?: unknown;
  note?: unknown;
}

interface UpdateEntryBody {
  id?: unknown;
  kind?: unknown;
  amount?: unknown;
  date?: unknown;
  note?: unknown;
}

interface DeleteEntryBody {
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
    const body = await readJsonObject<CreateEntryBody>(req);

    const personId =
      typeof body.personId === 'string' ? body.personId.trim() : '';
    if (!personId) {
      throw new HttpError(400, 'personId is required');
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

    const personExists = await client.execute({
      sql: 'SELECT id FROM haolats WHERE id = ?',
      args: [personId],
    });
    if (personExists.rows.length === 0) {
      throw new HttpError(404, 'Haolat person not found');
    }

    const id = generateId('he');
    await client.execute({
      sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      args: [id, personId, body.kind, amount, date, note],
    });

    const created: HaolatEntry = {
      id,
      personId,
      kind: body.kind,
      amount,
      date,
      note,
    };
    return jsonNoStore(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const client = getDbClient();
    const body = await readJsonObject<UpdateEntryBody>(req);

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) {
      throw new HttpError(400, 'Haolat entry id is required');
    }

    const updates: string[] = [];
    const args: Array<string | number> = [];

    if (body.kind !== undefined) {
      if (!isValidKind(body.kind)) {
        throw new HttpError(400, 'Invalid haolat entry kind');
      }
      updates.push('kind = ?');
      args.push(body.kind);
    }

    if (body.amount !== undefined) {
      const amount = parsePositiveAmount(body.amount);
      updates.push('amount = ?');
      args.push(amount);
    }

    if (body.date !== undefined) {
      if (typeof body.date !== 'string' || !body.date.trim()) {
        throw new HttpError(400, 'date must be a non-empty string');
      }
      updates.push('date = ?');
      args.push(body.date.trim());
    }

    if (body.note !== undefined) {
      if (typeof body.note !== 'string') {
        throw new HttpError(400, 'note must be a string');
      }
      updates.push('note = ?');
      args.push(body.note.trim());
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'No fields provided to update');
    }

    args.push(id);
    const result = await client.execute({
      sql: `UPDATE haolat_entries SET ${updates.join(', ')} WHERE id = ?`,
      args,
    });

    if (result.rowsAffected === 0) {
      throw new HttpError(404, 'Haolat entry not found');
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
      const body = await readJsonObject<DeleteEntryBody>(req);
      id = typeof body.id === 'string' ? body.id.trim() : '';
    }
    if (!id) {
      throw new HttpError(400, 'Haolat entry id is required');
    }

    const result = await client.execute({
      sql: 'DELETE FROM haolat_entries WHERE id = ?',
      args: [id],
    });

    if (result.rowsAffected === 0) {
      throw new HttpError(404, 'Haolat entry not found');
    }

    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
