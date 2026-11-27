import { NextRequest } from 'next/server';
import { attachSessionCookie, verifyPassword } from '@/lib/auth';
import { ensureInitialized, getDbClient } from '@/lib/db';
import {
  handleRouteError,
  HttpError,
  jsonNoStore,
  readJsonObject,
} from '@/lib/api-http';
import type { AuthUser } from '@/types/hishab';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface LoginBody {
  username?: unknown;
  password?: unknown;
}

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonObject<LoginBody>(req);
    const username =
      typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      throw new HttpError(400, 'Username and password are required');
    }

    await ensureInitialized();
    const client = getDbClient();

    const userRes = await client.execute({
      sql: 'SELECT id, username, password_hash FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
      args: [username],
    });

    if (userRes.rows.length === 0) {
      return jsonNoStore({ error: 'Invalid username or password' }, 401);
    }

    const row = userRes.rows[0];
    const storedHash = String(row.password_hash);
    if (!verifyPassword(password, storedHash)) {
      return jsonNoStore({ error: 'Invalid username or password' }, 401);
    }

    const user: AuthUser = {
      id: String(row.id),
      username: String(row.username),
    };

    const res = jsonNoStore({ authenticated: true, user }, 200);
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
