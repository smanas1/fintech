import { NextRequest } from 'next/server';
import { hashPassword, requireAuth, verifyPassword } from '@/lib/auth';
import { ensureInitialized, getDbClient } from '@/lib/db';
import {
  handleRouteError,
  HttpError,
  jsonNoStore,
  readJsonObject,
} from '@/lib/api-http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface ChangePasswordBody {
  currentPassword?: unknown;
  newPassword?: unknown;
}

export async function POST(req: NextRequest) {
  try {
    await ensureInitialized();
    const user = await requireAuth(req);
    const body = await readJsonObject<ChangePasswordBody>(req);

    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword) {
      throw new HttpError(400, 'Current password is required');
    }
    if (newPassword.trim().length < 6) {
      throw new HttpError(400, 'New password must be at least 6 characters');
    }

    const client = getDbClient();
    const userRes = await client.execute({
      sql: 'SELECT password_hash FROM users WHERE id = ? LIMIT 1',
      args: [user.id],
    });

    if (userRes.rows.length === 0) {
      throw new HttpError(401, 'Unauthorized');
    }

    const storedHash = String(userRes.rows[0].password_hash);
    if (!verifyPassword(currentPassword, storedHash)) {
      throw new HttpError(401, 'Current password is incorrect');
    }

    const nextHash = hashPassword(newPassword);
    await client.execute({
      sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
      args: [nextHash, user.id],
    });

    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    return handleRouteError(err);
  }
}
