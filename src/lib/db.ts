import { randomUUID } from 'node:crypto';
import { createClient, type Client, type InStatement } from '@libsql/client';
import { hashPassword } from '@/lib/auth';
import type {
  AppData,
  HaolatEntry,
  HaolatEntryKind,
  HaolatPerson,
  RecordItem,
  TransactionItem,
  TransactionType,
} from '@/types/hishab';

const DEFAULT_OWNER_USERNAME = 'smanas';
const DEFAULT_OWNER_PASSWORD_HASH =
  '09d08e3cb2c21be05467cdd2be837cbc:4319e6267550024e472fdb28a0c819e9c8e050fd938c87149b48478ef5beb533e4e48063ae4b73087bd968e6bc21f763aabfba54e62cc3c262d79016b7fa1e73';

let cachedClient: Client | null = null;
let cachedConfigKey = '';
let initPromise: Promise<void> | null = null;

export function getDbClient(): Client {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      'Missing TURSO_DATABASE_URL environment variable. Configure it in .env.local or Vercel environment settings.'
    );
  }

  const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
  const configKey = `${url}::${authToken ?? ''}`;

  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = createClient({
      url,
      authToken,
    });
    cachedConfigKey = configKey;
    initPromise = null;
  }

  return cachedClient;
}

export function generateId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

async function runInitialization(): Promise<void> {
  const client = getDbClient();

  await client.batch(
    [
      'PRAGMA foreign_keys = ON',
      `CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS records (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        archived INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        record_id TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('income','expense')),
        name TEXT NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        FOREIGN KEY(record_id) REFERENCES records(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS haolats (
        id TEXT PRIMARY KEY,
        person_name TEXT NOT NULL,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS haolat_entries (
        id TEXT PRIMARY KEY,
        person_id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK(kind IN ('lent','borrowed','received_payback','paid_payback')),
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        FOREIGN KEY(person_id) REFERENCES haolats(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      'CREATE INDEX IF NOT EXISTS idx_transactions_record_id ON transactions(record_id)',
      'CREATE INDEX IF NOT EXISTS idx_haolat_entries_person_id ON haolat_entries(person_id)',
    ],
    'write'
  );

  await seedInitialData(client);
  await seedInitialUser(client);
}

async function seedInitialUser(client: Client): Promise<void> {
  const authMetaRes = await client.execute({
    sql: 'SELECT value FROM app_meta WHERE key = ?',
    args: ['auth_seeded_v1'],
  });
  if (authMetaRes.rows.length > 0) {
    return;
  }

  const usersCountRes = await client.execute(
    'SELECT COUNT(*) AS cnt FROM users'
  );
  const usersCount = Number(usersCountRes.rows[0]?.cnt ?? 0);

  if (usersCount > 0) {
    await client.execute({
      sql: 'INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)',
      args: ['auth_seeded_v1', '1'],
    });
    return;
  }

  const envUsername = process.env.AUTH_INIT_USERNAME?.trim();
  const envPassword = process.env.AUTH_INIT_PASSWORD?.trim();

  const username =
    envUsername && envPassword ? envUsername : DEFAULT_OWNER_USERNAME;
  const passwordHash =
    envUsername && envPassword
      ? hashPassword(envPassword)
      : DEFAULT_OWNER_PASSWORD_HASH;
  const nowIso = new Date().toISOString();

  await client.batch(
    [
      {
        sql: 'INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)',
        args: ['usr_seed_owner', username, passwordHash, nowIso],
      },
      {
        sql: 'INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)',
        args: ['auth_seeded_v1', '1'],
      },
    ],
    'write'
  );
}

async function seedInitialData(client: Client): Promise<void> {

  const metaRes = await client.execute({
    sql: 'SELECT value FROM app_meta WHERE key = ?',
    args: ['seeded_v1'],
  });

  if (metaRes.rows.length > 0) {
    return;
  }

  const [recordsCountRes, haolatsCountRes] = await Promise.all([
    client.execute('SELECT COUNT(*) AS cnt FROM records'),
    client.execute('SELECT COUNT(*) AS cnt FROM haolats'),
  ]);

  const recordsCount = Number(recordsCountRes.rows[0]?.cnt ?? 0);
  const haolatsCount = Number(haolatsCountRes.rows[0]?.cnt ?? 0);

  if (recordsCount > 0 || haolatsCount > 0) {
    await client.execute({
      sql: 'INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)',
      args: ['seeded_v1', '1'],
    });
    return;
  }

  const now = Date.now();
  const monthlyCreated = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();
  const bazarCreated = new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString();
  const rahimCreated = new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString();
  const tanvirCreated = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();

  const seedStatements: InStatement[] = [
    'PRAGMA foreign_keys = ON',
    {
      sql: 'INSERT INTO records (id, name, created_at, archived) VALUES (?, ?, ?, ?)',
      args: ['rec_seed_monthly', 'Monthly Hishab', monthlyCreated, 0],
    },
    {
      sql: 'INSERT INTO records (id, name, created_at, archived) VALUES (?, ?, ?, ?)',
      args: ['rec_seed_bazar', 'Daily Bazar', bazarCreated, 0],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_1', 'rec_seed_monthly', 'income', 'Monthly Salary', 45000, isoDaysAgo(5)],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_2', 'rec_seed_monthly', 'expense', 'House Rent & Utility', 16500, isoDaysAgo(4)],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_3', 'rec_seed_monthly', 'expense', 'Internet & Mobile Bill', 1450, isoDaysAgo(2)],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_4', 'rec_seed_bazar', 'income', 'Bazar Budget', 8000, isoDaysAgo(4)],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_5', 'rec_seed_bazar', 'expense', 'Rice, Oil & Groceries', 2350, isoDaysAgo(3)],
    },
    {
      sql: 'INSERT INTO transactions (id, record_id, type, name, amount, date) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['tx_seed_6', 'rec_seed_bazar', 'expense', 'Fish & Vegetables', 980, isoDaysAgo(1)],
    },
    {
      sql: 'INSERT INTO haolats (id, person_name, archived, created_at) VALUES (?, ?, ?, ?)',
      args: ['hao_seed_rahim', 'Rahim Bhai', 0, rahimCreated],
    },
    {
      sql: 'INSERT INTO haolats (id, person_name, archived, created_at) VALUES (?, ?, ?, ?)',
      args: ['hao_seed_tanvir', 'Tanvir Ahmed', 0, tanvirCreated],
    },
    {
      sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['he_seed_1', 'hao_seed_rahim', 'lent', 3000, isoDaysAgo(6), 'Urgent hospital bill'],
    },
    {
      sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['he_seed_2', 'hao_seed_rahim', 'received_payback', 1000, isoDaysAgo(2), 'Partial bKash return'],
    },
    {
      sql: 'INSERT INTO haolat_entries (id, person_id, kind, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      args: ['he_seed_3', 'hao_seed_tanvir', 'borrowed', 1500, isoDaysAgo(3), 'Dinner & Uber split'],
    },
    {
      sql: 'INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)',
      args: ['seeded_v1', '1'],
    },
  ];

  await client.batch(seedStatements, 'write');
}

export async function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = runInitialization().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function fetchFullAppData(): Promise<AppData> {
  const client = getDbClient();

  const [recordsRes, txRes, haolatsRes, entriesRes] = await Promise.all([
    client.execute(
      'SELECT id, name, created_at, archived FROM records ORDER BY created_at DESC, rowid DESC'
    ),
    client.execute(
      'SELECT id, record_id, type, name, amount, date FROM transactions ORDER BY date DESC, rowid DESC'
    ),
    client.execute(
      'SELECT id, person_name, archived, created_at FROM haolats ORDER BY created_at DESC, rowid DESC'
    ),
    client.execute(
      'SELECT id, person_id, kind, amount, date, note FROM haolat_entries ORDER BY date DESC, rowid DESC'
    ),
  ]);

  const txByRecord = new Map<string, TransactionItem[]>();
  for (const row of txRes.rows) {
    const recordId = String(row.record_id);
    const list = txByRecord.get(recordId) ?? [];
    list.push({
      id: String(row.id),
      recordId,
      type: String(row.type) as TransactionType,
      name: String(row.name),
      amount: Number(row.amount),
      date: String(row.date),
    });
    txByRecord.set(recordId, list);
  }

  const records: RecordItem[] = recordsRes.rows.map((row) => {
    const id = String(row.id);
    return {
      id,
      name: String(row.name),
      createdAt: String(row.created_at),
      archived: Boolean(Number(row.archived)),
      transactions: txByRecord.get(id) ?? [],
    };
  });

  const entriesByPerson = new Map<string, HaolatEntry[]>();
  for (const row of entriesRes.rows) {
    const personId = String(row.person_id);
    const list = entriesByPerson.get(personId) ?? [];
    list.push({
      id: String(row.id),
      personId,
      kind: String(row.kind) as HaolatEntryKind,
      amount: Number(row.amount),
      date: String(row.date),
      note: String(row.note ?? ''),
    });
    entriesByPerson.set(personId, list);
  }

  const haolats: HaolatPerson[] = haolatsRes.rows.map((row) => {
    const id = String(row.id);
    return {
      id,
      personName: String(row.person_name),
      archived: Boolean(Number(row.archived)),
      createdAt: String(row.created_at),
      entries: entriesByPerson.get(id) ?? [],
    };
  });

  return { records, haolats };
}
