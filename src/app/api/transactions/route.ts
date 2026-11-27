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
import type { TransactionItem, TransactionType } from '@/types/hishab';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface CreateTransactionBody {
  recordId?: unknown;
  type?: unknown;
  name?: unknown;
  amount?: unknown;
  date?: unknown;
}

interface UpdateTransactionBody {
  id?: unknown;
  type?: unknown;
  name?: unknown;
  amount?: unknown;
  date?: unknown;
}

interface DeleteTransactionBody {
  id?: unknown;
}

function isValidTransactionType(val: unknown): val is TransactionType {
  return val === 'income' || val === 'expense';
}

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);
    await ensureInitialized();
    const client = getDbClient();
    const body = await readJsonObject<CreateTransactionBody>(req);

    const recordId =
      typeof body.recordId === 'string' ? body.recordId.trim() : '';
    if (!recordId) {
      throw new HttpError(400, 'recordId is required');
    }
    if (!isValidTransactionType(body.type)) {
      throw new HttpError(400, "type must be 'income' or 'expense'");
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      throw new HttpError(400, 'Transaction name is required');
    }
    const amount = parsePositiveAmount(body.amount);
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    if (!date) {
      throw new HttpError(400, 'date is required');
    }

    const recordExists = await client.execute({
      sql: 'SELECT id FROM records WHERE id = ?',
      args: [recordId],
    });
    if (recordExists.rows.length === 0) {
      throw new HttpError(404, 'Parent record not found');
    }

    const id = generateId('tx');
    await client.execute({
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: [id, recordId, body.type, name, amount, date],
    });

    const created: TransactionItem = {
      id,
      recordId,
      type: body.type,
      name,
      amount,
      date,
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
    const body = await readJsonObject<UpdateTransactionBody>(req);

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) {
      throw new HttpError(400, 'Transaction id is required');
    }

    const updates: string[] = [];
    const args: Array<string | number> = [];

    if (body.type !== undefined) {
      if (!isValidTransactionType(body.type)) {
        throw new HttpError(400, "type must be 'income' or 'expense'");
      }
      updates.push('type = ?');
      args.push(body.type);
    }

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        throw new HttpError(400, 'name must be a non-empty string');
      }
      updates.push('name = ?');
      args.push(body.name.trim());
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

    if (updates.length === 0) {
      throw new HttpError(400, 'No fields provided to update');
    }

    args.push(id);
    const result = await client.execute({
      sql: `UPDATE transactions SET ${updates.join(', ')} WHERE id = ?`,
      args,
    });

    if (result.rowsAffected === 0) {
      throw new HttpError(404, 'Transaction not found');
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
      const body = await readJsonObject<DeleteTransactionBody>(req);
      id = typeof body.id === 'string' ? body.id.trim() : '';
    }
    if (!id) {
      throw new HttpError(400, 'Transaction id is required');
    }

    const result = await client.execute({
      sql: 'DELETE FROM transactions WHERE id = ?',
      args: [id],
    });

    if (result.rowsAffected === 0) {
      throw new HttpError(404, 'Transaction not found');
    }

    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
