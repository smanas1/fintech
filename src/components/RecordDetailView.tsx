'use client';

import React, { useMemo, useState } from 'react';
import type { RecordItem, TransactionItem, TransactionType } from '../types/hishab';
import { formatBDT, formatDateWithDay, getRecordStats } from '../utils/format';

interface RecordDetailViewProps {
  record: RecordItem;
  onBack: () => void;
  onRenameRecord: (record: RecordItem) => void;
  onArchiveRecord: (record: RecordItem) => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: TransactionItem) => void;
  onDeleteTransaction: (tx: TransactionItem) => void;
}

export const RecordDetailView: React.FC<RecordDetailViewProps> = ({
  record,
  onBack,
  onRenameRecord,
  onArchiveRecord,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');

  const stats = getRecordStats(record);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...record.transactions]
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (q && !tx.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.id.localeCompare(a.id);
      });
  }, [record.transactions, search, typeFilter]);

  return (
    <div className="space-y-5">
      {/* Top Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:text-sm"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {record.name}
            </h2>
            <p className="text-xs text-slate-500">
              {stats.count} {stats.count === 1 ? 'transaction' : 'transactions'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRenameRecord(record)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Rename
          </button>
          <button
            type="button"
            onClick={() => onArchiveRecord(record)}
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            Archive
          </button>
          <button
            type="button"
            onClick={onAddTransaction}
            className="hidden items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:inline-flex"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add Hishab
          </button>
        </div>
      </div>

      {/* 3-Card Summary */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-xs sm:p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Income
          </span>
          <p className="mt-1 text-base font-bold text-emerald-600 sm:text-xl">
            {formatBDT(stats.income)}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-white p-3.5 shadow-xs sm:p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Expense
          </span>
          <p className="mt-1 text-base font-bold text-rose-600 sm:text-xl">
            {formatBDT(stats.expense)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-3.5 shadow-xs sm:p-4 ${
            stats.balance >= 0
              ? 'border-indigo-100 bg-indigo-50/70'
              : 'border-rose-200 bg-rose-50/80'
          }`}
        >
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              stats.balance >= 0 ? 'text-indigo-700' : 'text-rose-700'
            }`}
          >
            Balance
          </span>
          <p
            className={`mt-1 text-base font-bold sm:text-xl ${
              stats.balance >= 0 ? 'text-indigo-700' : 'text-rose-700'
            }`}
          >
            {formatBDT(stats.balance)}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bazar, rickshaw, salary..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {(['all', 'income', 'expense'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setTypeFilter(filter)}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition sm:flex-none ${
                typeFilter === filter
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {record.transactions.length === 0
              ? 'No transactions in this ledger yet.'
              : 'No matching transactions found.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {record.transactions.length === 0
              ? 'Add your first income or expense entry using the Add Hishab button.'
              : 'Try adjusting your search keyword or filter.'}
          </p>
          {record.transactions.length === 0 && (
            <button
              type="button"
              onClick={onAddTransaction}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              + Add Hishab
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          {filteredTransactions.map((tx) => {
            const isIncome = tx.type === 'income';
            return (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/70 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isIncome
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {isIncome ? (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                        <path d="M12 19V5M5 12l7-7 7 7" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                        <path d="M12 5v14M5 12l7 7 7-7" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {tx.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateWithDay(tx.date, true)}
                    </p>
                  </div>
                </div>

                <div className="ml-auto flex items-center gap-3">
                  <span
                    className={`text-sm font-bold sm:text-base ${
                      isIncome ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatBDT(tx.amount)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      aria-label={`Edit ${tx.name}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx)}
                      aria-label={`Delete ${tx.name}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
