import { NextRequest, NextResponse } from 'next/server';

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
} as const;

export function jsonNoStore(payload: unknown, status = 200): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return jsonNoStore({ error: err.message }, err.status);
  }

  console.error('[api error]', err);
  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Internal server error';
  return jsonNoStore({ error: message }, 500);
}

export async function readJsonObject<T = Record<string, unknown>>(
  req: NextRequest
): Promise<T> {
  let parsed: unknown;
  try {
    const raw = await req.text();
    if (!raw.trim()) {
      return {} as T;
    }
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }

  return parsed as T;
}

export function parsePositiveAmount(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, 'amount must be a positive number');
  }
  return num;
}
