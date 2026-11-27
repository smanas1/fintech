import type {
  HaolatEntryKind,
  HaolatPerson,
  RecordItem,
} from '../types/hishab';

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateWithDay(dateStr: string, shortDay = false): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  let date: Date;
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    date = new Date(year, month, day);
  } else {
    date = new Date(dateStr);
  }

  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }

  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: shortDay ? 'short' : 'long',
  }).format(date);
  const datePart = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return `${weekday}, ${datePart}`;
}

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);
  return safe < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

export interface RecordStats {
  income: number;
  expense: number;
  balance: number;
  count: number;
}

export function getRecordStats(record: RecordItem): RecordStats {
  let income = 0;
  let expense = 0;
  for (const tx of record.transactions) {
    if (tx.type === 'income') {
      income += tx.amount;
    } else {
      expense += tx.amount;
    }
  }
  return {
    income,
    expense,
    balance: income - expense,
    count: record.transactions.length,
  };
}

export function getPersonHaolatNet(person: HaolatPerson): number {
  let net = 0;
  for (const entry of person.entries) {
    switch (entry.kind) {
      case 'lent':
      case 'paid_payback':
        net += entry.amount;
        break;
      case 'borrowed':
      case 'received_payback':
        net -= entry.amount;
        break;
    }
  }
  return net;
}

export function getPersonLastDate(person: HaolatPerson): string {
  if (!person.entries.length) {
    return person.createdAt ? person.createdAt.slice(0, 10) : '';
  }
  let latest = person.entries[0].date;
  for (const entry of person.entries) {
    if (entry.date > latest) {
      latest = entry.date;
    }
  }
  return latest;
}

export interface HaolatEntryMeta {
  kind: HaolatEntryKind;
  label: string;
  englishLabel: string;
  badgeClass: string;
  amountClass: string;
  dotClass: string;
  sign: '+' | '-';
}

export function getHaolatEntryMeta(kind: HaolatEntryKind): HaolatEntryMeta {
  switch (kind) {
    case 'lent':
      return {
        kind,
        label: 'Haolat Dilam',
        englishLabel: 'Lent (Pabo +)',
        badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
        amountClass: 'text-emerald-600',
        dotClass: 'bg-emerald-500',
        sign: '+',
      };
    case 'borrowed':
      return {
        kind,
        label: 'Haolat Nilam',
        englishLabel: 'Borrowed (Dibo +)',
        badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
        amountClass: 'text-rose-600',
        dotClass: 'bg-rose-500',
        sign: '-',
      };
    case 'received_payback':
      return {
        kind,
        label: 'Payback Pelam',
        englishLabel: 'Received Back',
        badgeClass: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
        amountClass: 'text-sky-600',
        dotClass: 'bg-sky-500',
        sign: '-',
      };
    case 'paid_payback':
      return {
        kind,
        label: 'Payback Dilam',
        englishLabel: 'Paid Back',
        badgeClass: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
        amountClass: 'text-amber-700',
        dotClass: 'bg-amber-500',
        sign: '+',
      };
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
