export type TransactionType = 'income' | 'expense';

export interface TransactionItem {
  id: string;
  recordId?: string;
  type: TransactionType;
  name: string;
  amount: number;
  date: string;
}

export interface RecordItem {
  id: string;
  name: string;
  createdAt: string;
  archived: boolean;
  transactions: TransactionItem[];
}

export type HaolatEntryKind = 'lent' | 'borrowed' | 'received_payback' | 'paid_payback';

export interface HaolatEntry {
  id: string;
  personId?: string;
  kind: HaolatEntryKind;
  amount: number;
  date: string;
  note: string;
}

export interface HaolatPerson {
  id: string;
  personName: string;
  archived: boolean;
  createdAt: string;
  entries: HaolatEntry[];
}

export interface AppData {
  records: RecordItem[];
  haolats: HaolatPerson[];
}

export interface AuthUser {
  id: string;
  username: string;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
}
