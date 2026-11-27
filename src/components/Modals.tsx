'use client';

import React, { useEffect, useState } from 'react';
import type {
  HaolatEntry,
  HaolatEntryKind,
  HaolatPerson,
  RecordItem,
  TransactionItem,
  TransactionType,
} from '../types/hishab';
import {
  formatBDT,
  formatDateWithDay,
  getHaolatEntryMeta,
  getPersonHaolatNet,
  getTodayISO,
} from '../utils/format';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  isBusy?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  isBusy = false,
  onClose,
  children,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBusy, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-slide-up w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="modal-title" className="text-lg font-bold text-slate-900">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. Record Create / Rename Modal                                            */
/* -------------------------------------------------------------------------- */

interface RecordModalProps {
  mode: 'create' | 'rename';
  initialName?: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export const RecordModal: React.FC<RecordModalProps> = ({
  mode,
  initialName = '',
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a record name.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save record.');
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={mode === 'create' ? 'New Khata Record' : 'Rename Record'}
      subtitle={
        mode === 'create'
          ? 'Organize transactions by month, trip, or category.'
          : 'Update the title of this ledger.'
      }
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="record-name-input"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Record Name
          </label>
          <input
            id="record-name-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. November 2026, Home Bazar"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : mode === 'create' ? 'Create Record' : 'Save Name'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Add / Edit Hishab (Transaction) Modal                                   */
/* -------------------------------------------------------------------------- */

interface TransactionModalProps {
  initialTx?: TransactionItem | null;
  onClose: () => void;
  onSubmit: (payload: {
    type: TransactionType;
    name: string;
    amount: number;
    date: string;
  }) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  initialTx,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<TransactionType>(initialTx?.type ?? 'expense');
  const [name, setName] = useState(initialTx?.name ?? '');
  const [amount, setAmount] = useState(
    initialTx ? String(initialTx.amount) : ''
  );
  const [date, setDate] = useState(initialTx?.date ?? getTodayISO());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    const numAmount = Number(amount);
    if (!trimmedName) {
      setError('Please enter a description (e.g. Bazar, Salary).');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please pick a valid date.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSubmit({
        type,
        name: trimmedName,
        amount: numAmount,
        date,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save transaction.'
      );
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={initialTx ? 'Edit Hishab' : 'Add Hishab'}
      subtitle="Record an income or expense entry in BDT (৳)."
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
              type === 'expense'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Expense (-)
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
              type === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Income (+)
          </button>
        </div>

        <div>
          <label
            htmlFor="tx-name"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Title / Description
          </label>
          <input
            id="tx-name"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Kacha Bazar, Rickshaw Fare, Salary"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Amount (৳)
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {/* Live Date Preview */}
        <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
          Selected Date:{' '}
          <span className="font-semibold text-slate-900">
            {formatDateWithDay(date, false)}
          </span>
        </div>

        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : initialTx ? 'Update Hishab' : 'Save Hishab'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. New Haolat Modal                                                        */
/* -------------------------------------------------------------------------- */

interface NewHaolatModalProps {
  existingPeople: HaolatPerson[];
  onClose: () => void;
  onSubmit: (payload: {
    personName: string;
    kind: 'lent' | 'borrowed';
    amount: number;
    date: string;
    note: string;
  }) => Promise<void>;
}

export const NewHaolatModal: React.FC<NewHaolatModalProps> = ({
  existingPeople,
  onClose,
  onSubmit,
}) => {
  const [kind, setKind] = useState<'lent' | 'borrowed'>('lent');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmedPerson = personName.trim();
    const numAmount = Number(amount);

    if (!trimmedPerson) {
      setError('Please enter the person name.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please pick a date.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSubmit({
        personName: trimmedPerson,
        kind,
        amount: numAmount,
        date,
        note: note.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save haolat.');
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="New Haolat"
      subtitle="If the person already exists, this entry merges into their ledger."
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setKind('lent')}
            className={`rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
              kind === 'lent'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Haolat Dilam (Pabo)
          </button>
          <button
            type="button"
            onClick={() => setKind('borrowed')}
            className={`rounded-lg py-2 text-xs font-bold transition sm:text-sm ${
              kind === 'borrowed'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Haolat Nilam (Dibo)
          </button>
        </div>

        <div>
          <label
            htmlFor="haolat-person-name"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Person Name
          </label>
          <input
            id="haolat-person-name"
            type="text"
            list="haolat-person-suggestions"
            autoFocus
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="e.g. Rafiq, Tanvir Bhai"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <datalist id="haolat-person-suggestions">
            {existingPeople.map((p) => (
              <option key={p.id} value={p.personName} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="haolat-amount"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Amount (৳)
            </label>
            <input
              id="haolat-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="haolat-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Date
            </label>
            <input
              id="haolat-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
          Selected Date:{' '}
          <span className="font-semibold text-slate-900">
            {formatDateWithDay(date, false)}
          </span>
        </div>

        <div>
          <label
            htmlFor="haolat-note"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Short Note (Optional)
          </label>
          <input
            id="haolat-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Lunch bill, Emergency cash"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Haolat'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Haolat Entry Modal (Payback / Abar / Edit)                              */
/* -------------------------------------------------------------------------- */

interface HaolatEntryModalProps {
  mode: 'payback' | 'abar' | 'edit';
  person: HaolatPerson;
  initialEntry?: HaolatEntry | null;
  onClose: () => void;
  onSubmit: (payload: {
    kind: HaolatEntryKind;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void>;
}

export const HaolatEntryModal: React.FC<HaolatEntryModalProps> = ({
  mode,
  person,
  initialEntry,
  onClose,
  onSubmit,
}) => {
  const net = getPersonHaolatNet(person);

  const defaultKind: HaolatEntryKind =
    mode === 'edit' && initialEntry
      ? initialEntry.kind
      : mode === 'payback'
        ? net < 0
          ? 'paid_payback'
          : 'received_payback'
        : net < 0
          ? 'borrowed'
          : 'lent';

  const [kind, setKind] = useState<HaolatEntryKind>(defaultKind);
  const [amount, setAmount] = useState(
    initialEntry ? String(initialEntry.amount) : ''
  );
  const [date, setDate] = useState(initialEntry?.date ?? getTodayISO());
  const [note, setNote] = useState(initialEntry?.note ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const absNet = Math.abs(net);
  const showFullButton = mode === 'payback' && absNet > 0;

  const availableKinds: HaolatEntryKind[] =
    mode === 'payback'
      ? ['received_payback', 'paid_payback']
      : mode === 'abar'
        ? ['lent', 'borrowed']
        : ['lent', 'borrowed', 'received_payback', 'paid_payback'];

  const modalTitle =
    mode === 'payback'
      ? `Payback / Porishodh • ${person.personName}`
      : mode === 'abar'
        ? `Abar Haolat • ${person.personName}`
        : `Edit Entry • ${person.personName}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please pick a valid date.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSubmit({
        kind,
        amount: numAmount,
        date,
        note: note.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={modalTitle}
      subtitle={
        net > 0
          ? `Current balance: Pabo ${formatBDT(net)}`
          : net < 0
            ? `Current balance: Dibo ${formatBDT(Math.abs(net))}`
            : 'Current balance: Settled ৳0'
      }
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className={`grid gap-2 rounded-xl bg-slate-100 p-1 ${
            availableKinds.length === 2 ? 'grid-cols-2' : 'grid-cols-2'
          }`}
        >
          {availableKinds.map((k) => {
            const meta = getHaolatEntryMeta(k);
            const active = kind === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-indigo-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="haolat-entry-amount"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Amount (৳)
              </label>
              {showFullButton && (
                <button
                  type="button"
                  onClick={() => setAmount(String(absNet))}
                  className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  Full: {formatBDT(absNet)}
                </button>
              )}
            </div>
            <input
              id="haolat-entry-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="haolat-entry-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Date
            </label>
            <input
              id="haolat-entry-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
          Selected Date:{' '}
          <span className="font-semibold text-slate-900">
            {formatDateWithDay(date, false)}
          </span>
        </div>

        <div>
          <label
            htmlFor="haolat-entry-note"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Short Note (Optional)
          </label>
          <input
            id="haolat-entry-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. bKash, Cash payback"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : mode === 'edit' ? 'Update Entry' : 'Save Entry'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Rename Person Modal                                                     */
/* -------------------------------------------------------------------------- */

interface RenamePersonModalProps {
  initialName: string;
  onClose: () => void;
  onSubmit: (personName: string) => Promise<void>;
}

export const RenamePersonModal: React.FC<RenamePersonModalProps> = ({
  initialName,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a person name.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename person.');
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Rename Person"
      subtitle="Update the contact name on this haolat ledger."
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="rename-person-input"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Person Name
          </label>
          <input
            id="rename-person-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Name'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Custom Confirmation Modal                                               */
/* -------------------------------------------------------------------------- */

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning' | 'primary';
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel,
  tone = 'danger',
  onClose,
  onConfirm,
}) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const btnClass =
    tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : tone === 'warning'
        ? 'bg-amber-600 hover:bg-amber-700 text-white'
        : 'bg-indigo-600 hover:bg-indigo-700 text-white';

  const handleConfirm = async () => {
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
      setSaving(false);
    }
  };

  return (
    <ModalShell title={title} isBusy={saving} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition disabled:opacity-60 ${btnClass}`}
          >
            {saving ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Backup & Restore JSON Modal                                             */
/* -------------------------------------------------------------------------- */

interface BackupModalProps {
  records: RecordItem[];
  haolats: HaolatPerson[];
  onClose: () => void;
  onRestore: (payload: {
    records: RecordItem[];
    haolats: HaolatPerson[];
  }) => Promise<void>;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  records,
  haolats,
  onClose,
  onRestore,
}) => {
  const [parsedBackup, setParsedBackup] = useState<{
    records: RecordItem[];
    haolats: HaolatPerson[];
    fileName: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(false);

  const handleExport = () => {
    const payload = {
      app: 'Fin Tech',
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
      haolats,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fin-tech-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setParsedBackup(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text) as {
        records?: unknown;
        haolats?: unknown;
      };
      if (
        !data ||
        typeof data !== 'object' ||
        !Array.isArray(data.records) ||
        !Array.isArray(data.haolats)
      ) {
        setError(
          'Invalid backup format. Expected JSON with "records" and "haolats" arrays.'
        );
        return;
      }

      setParsedBackup({
        records: data.records as RecordItem[],
        haolats: data.haolats as HaolatPerson[],
        fileName: file.name,
      });
    } catch {
      setError('Could not read JSON file. Please verify the file is valid JSON.');
    }
  };

  const handleRestoreClick = async () => {
    if (!parsedBackup || restoring) return;
    setError('');
    setRestoring(true);
    try {
      await onRestore({
        records: parsedBackup.records,
        haolats: parsedBackup.haolats,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore backup.');
      setRestoring(false);
    }
  };

  return (
    <ModalShell
      title="Backup & Restore"
      subtitle="Export all ledgers to JSON or restore from a previous backup."
      isBusy={restoring}
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Export Card */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-sm font-bold text-slate-900">Export JSON Backup</h4>
          <p className="mt-1 text-xs text-slate-600">
            Currently storing {records.length}{' '}
            {records.length === 1 ? 'record' : 'records'} and {haolats.length}{' '}
            haolat {haolats.length === 1 ? 'person' : 'people'}.
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:text-sm"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download Backup JSON
          </button>
        </div>

        {/* Import Card */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
          <h4 className="text-sm font-bold text-slate-900">Restore from JSON</h4>
          <p className="mt-1 text-xs text-slate-600">
            Restoring replaces your current database data with the backup file.
          </p>

          <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50/40">
            <span>
              {parsedBackup ? parsedBackup.fileName : 'Choose .json backup file'}
            </span>
            <input
              type="file"
              accept=".json,application/json"
              disabled={restoring}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {parsedBackup && (
            <div className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-700 ring-1 ring-slate-200">
              Ready to restore{' '}
              <span className="font-bold">{parsedBackup.records.length}</span>{' '}
              records and{' '}
              <span className="font-bold">{parsedBackup.haolats.length}</span>{' '}
              haolat accounts.
            </div>
          )}

          {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}

          {parsedBackup && (
            <button
              type="button"
              disabled={restoring}
              onClick={handleRestoreClick}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60 sm:text-sm"
            >
              {restoring ? 'Restoring Database...' : 'Confirm & Restore Backup'}
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Change Password Modal                                                   */
/* -------------------------------------------------------------------------- */

interface ChangePasswordModalProps {
  onClose: () => void;
  onSubmit: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<void>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  onClose,
  onSubmit,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSubmit({ currentPassword, newPassword });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update password.'
      );
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Change Password"
      subtitle="Update your Fin Tech account password."
      isBusy={saving}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="current-password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Current Password
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            value={currentPassword}
            disabled={saving}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="new-password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            New Password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            disabled={saving}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-new-password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Confirm New Password
          </label>
          <input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            disabled={saving}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
          />
        </div>

        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
