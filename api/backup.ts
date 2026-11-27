import type { InStatement } from '@libsql/client';
import {
  ensureInitialized,
  generateId,
  getDbClient,
  type HaolatEntryKind,
  type TransactionType,
} from './_lib/db';
import {
  handleApiError,
  handleOptions,
  HttpError,
  methodNotAllowed,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http';

const VALID_TX_TYPES: ReadonlySet<TransactionType> = new Set([
  'income',
  'expense',
]);

const VALID_HAOLAT_KINDS: ReadonlySet<HaolatEntryKind> = new Set([
  'lent',
  'borrowed',
  'received_payback',
  'paid_payback',
]);

interface BackupPayload {
  records?: unknown;
  haolats?: unknown;
}

function asNonEmptyString(val: unknown, fallback?: string): string | null {
  if (typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  return fallback ?? null;
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  if (handleOptions(req, res)) return;

  if (req.method !== 'POST') {
    methodNotAllowed(res, ['POST']);
    return;
  }

  try {
    await ensureInitialized();
    const client = getDbClient();
    const body = await readJsonBody<BackupPayload>(req);

    if (!Array.isArray(body.records) || !Array.isArray(body.haolats)) {
      throw new HttpError(
        400,
        'Backup payload must include records[] and haolats[] arrays'
      );
    }

    const statements: InStatement[] = [
      'PRAGMA foreign_keys = ON',
      'DELETE FROM transactions',
      'DELETE FROM records',
      'DELETE FROM haolat_entries',
      'DELETE FROM haolats',
    ];

    for (let i = 0; i < body.records.length; i++) {
      const rawRec = body.records[i];
      if (typeof rawRec !== 'object' || rawRec === null) {
        throw new HttpError(400, `Invalid record at index ${i}`);
      }
      const rec = rawRec as Record<string, unknown>;
      const recId = asNonEmptyString(rec.id) ?? generateId('rec');
      const recName = asNonEmptyString(rec.name);
      if (!recName) {
        throw new HttpError(400, `Record at index ${i} is missing name`);
      }
      const createdAt =
        asNonEmptyString(rec.createdAt) ?? new Date().toISOString();
      const archived = rec.archived ? 1 : 0;

      statements.push({
        sql: 'INSERT INTO records (id, name, created_at, archived) VALUES (?, ?, ?, ?)',
        args: [recId, recName, createdAt, archived],
      });

      const txs = Array.isArray(rec.transactions) ? rec.transactions : [];
      for (let j = 0; j < txs.length; j++) {
        const rawTx = txs[j];
        if (typeof rawTx !== 'object' || rawTx === null) {
          throw new HttpError(
            400,
            `Invalid transaction at record ${i}, index ${j}`
          );
        }
        const tx = rawTx as Record<string, unknown>;
        const txId = asNonEmptyString(tx.id) ?? generateId('tx');
        const txType = tx.type;
        if (
          typeof txType !== 'string' ||
          !VALID_TX_TYPES.has(txType as TransactionType)
        ) {
          throw new HttpError(
            400,
            `Invalid transaction type at record ${i}, index ${j}`
          );
        }
        const txName = asNonEmptyString(tx.name);
        if (!txName) {
          throw new HttpError(
            400,
            `Transaction missing name at record ${i}, index ${j}`
          );
        }
        const amount = Number(tx.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new HttpError(
            400,
            `Invalid transaction amount at record ${i}, index ${j}`
          );
        }
        const date = asNonEmptyString(tx.date);
        if (!date) {
          throw new HttpError(
            400,
            `Transaction missing date at record ${i}, index ${j}`
          );
        }

        statements.push({
          sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
          args: [txId, recId, txType, txName, amount, date],
        });
      }
    }

    for (let i = 0; i < body.haolats.length; i++) {
      const rawPerson = body.haolats[i];
      if (typeof rawPerson !== 'object' || rawPerson === null) {
        throw new HttpError(400, `Invalid haolat person at index ${i}`);
      }
      const person = rawPerson as Record<string, unknown>;
      const personId = asNonEmptyString(person.id) ?? generateId('hao');
      const personName = asNonEmptyString(person.personName);
      if (!personName) {
        throw new HttpError(
          400,
          `Haolat person at index ${i} is missing personName`
        );
      }
      const createdAt =
        asNonEmptyString(person.createdAt) ?? new Date().toISOString();
      const archived = person.archived ? 1 : 0;

      statements.push({
        sql: 'INSERT INTO haolats (id, person_name, archived, created_at) VALUES (?, ?, ?, ?)',
        args: [personId, personName, archived, createdAt],
      });

      const entries = Array.isArray(person.entries) ? person.entries : [];
      for (let j = 0; j < entries.length; j++) {
        const rawEntry = entries[j];
        if (typeof rawEntry !== 'object' || rawEntry === null) {
          throw new HttpError(
            400,
            `Invalid haolat entry at person ${i}, index ${j}`
          );
        }
        const entry = rawEntry as Record<string, unknown>;
        const entryId = asNonEmptyString(entry.id) ?? generateId('he');
        const kind = entry.kind;
        if (
          typeof kind !== 'string' ||
          !VALID_HAOLAT_KINDS.has(kind as HaolatEntryKind)
        ) {
          throw new HttpError(
            400,
            `Invalid haolat entry kind at person ${i}, index ${j}`
          );
        }
        const amount = Number(entry.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new HttpError(
            400,
            `Invalid haolat entry amount at person ${i}, index ${j}`
          );
        }
        const date = asNonEmptyString(entry.date);
        if (!date) {
          throw new HttpError(
            400,
            `Haolat entry missing date at person ${i}, index ${j}`
          );
        }
        const note = typeof entry.note === 'string' ? entry.note.trim() : '';

        statements.push({
          sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
          args: [entryId, personId, kind, amount, date, note],
        });
      }
    }

    statements.push({
      sql: 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      args: ['seeded_v1', '1'],
    });

    await client.batch(statements, 'write');

    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleApiError(res, err);
  }
}
