import type {
  AppData,
  AuthSessionResponse,
  HaolatEntry,
  HaolatEntryKind,
  HaolatPerson,
  RecordItem,
  TransactionItem,
  TransactionType,
} from '../types/hishab';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  const res = await fetch(url, {
    cache: 'no-store',
    credentials: 'same-origin',
    ...init,
    headers,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const errObj = parsed as { error?: string; message?: string } | null;
    const msg =
      errObj?.error ||
      errObj?.message ||
      `Request failed with status ${res.status}`;
    throw new ApiError(msg, res.status);
  }

  return parsed as T;
}

export const api = {
  getMe(): Promise<AuthSessionResponse> {
    return request<AuthSessionResponse>('/api/auth/me');
  },

  login(payload: {
    username: string;
    password: string;
  }): Promise<AuthSessionResponse> {
    return request<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getData(): Promise<AppData> {
    return request<AppData>('/api/data');
  },

  createRecord(payload: { name: string }): Promise<RecordItem> {
    return request<RecordItem>('/api/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateRecord(payload: {
    id: string;
    name?: string;
    archived?: boolean;
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/records', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteRecord(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(
      `/api/records?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  createTransaction(payload: {
    recordId: string;
    type: TransactionType;
    name: string;
    amount: number;
    date: string;
  }): Promise<TransactionItem> {
    return request<TransactionItem>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateTransaction(payload: {
    id: string;
    type?: TransactionType;
    name?: string;
    amount?: number;
    date?: string;
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/transactions', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteTransaction(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(
      `/api/transactions?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  createHaolat(payload: {
    personName: string;
    kind: HaolatEntryKind;
    amount: number;
    date: string;
    note: string;
  }): Promise<{ personId: string; merged: boolean }> {
    return request<{ personId: string; merged: boolean }>('/api/haolats', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateHaolat(payload: {
    id: string;
    personName?: string;
    archived?: boolean;
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/haolats', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteHaolat(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(
      `/api/haolats?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  createHaolatEntry(payload: {
    personId: string;
    kind: HaolatEntryKind;
    amount: number;
    date: string;
    note: string;
  }): Promise<HaolatEntry> {
    return request<HaolatEntry>('/api/haolat-entries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateHaolatEntry(payload: {
    id: string;
    kind?: HaolatEntryKind;
    amount?: number;
    date?: string;
    note?: string;
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/haolat-entries', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteHaolatEntry(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(
      `/api/haolat-entries?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  restoreBackup(payload: {
    records: RecordItem[];
    haolats: HaolatPerson[];
  }): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/api/backup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
