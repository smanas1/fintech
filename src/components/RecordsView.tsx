'use client';

import React from 'react';
import type { RecordItem } from '../types/hishab';
import { formatBDT, formatDateWithDay, getRecordStats } from '../utils/format';

interface RecordsViewProps {
  records: RecordItem[];
  onOpenRecord: (id: string) => void;
  onCreateRecord: () => void;
  onRenameRecord: (record: RecordItem) => void;
  onArchiveRecord: (record: RecordItem) => void;
  onDeleteRecord: (record: RecordItem) => void;
}

export const RecordsView: React.FC<RecordsViewProps> = ({
  records,
  onOpenRecord,
  onCreateRecord,
  onRenameRecord,
  onArchiveRecord,
  onDeleteRecord,
}) => {
  let totalIncome = 0;
  let totalExpense = 0;

  for (const rec of records) {
    const stats = getRecordStats(rec);
    totalIncome += stats.income;
    totalExpense += stats.expense;
  }

  const netBalance = totalIncome - totalExpense;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Khata Records
          </h2>
          <p className="text-sm text-slate-500">
            Track monthly budgets, bazar ledgers, and personal accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateRecord}
          className="hidden items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700 sm:inline-flex"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Record
        </button>
      </div>

      {/* Overall Active Summary */}
      <section aria-label="Overall summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Total Income
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
            {formatBDT(totalIncome)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Across {records.length} active {records.length === 1 ? 'khata' : 'khatas'}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Total Expense
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M12 5v14M5 12l7 7 7-7" />
              </svg>
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
            {formatBDT(totalExpense)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Total active spending</p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            netBalance >= 0
              ? 'border-indigo-100 bg-gradient-to-br from-indigo-600 to-violet-600 text-white'
              : 'border-rose-200 bg-gradient-to-br from-rose-600 to-rose-700 text-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/85">
              Net Balance
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white">
              ৳
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatBDT(netBalance)}
          </p>
          <p className="mt-0.5 text-xs text-white/80">
            {netBalance >= 0 ? 'Surplus across active records' : 'Deficit across active records'}
          </p>
        </div>
      </section>

      {/* Record Cards Grid or Empty State */}
      {records.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl font-bold text-indigo-600">
            ৳
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No active khata records yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Create your first ledger — like &ldquo;November 2026&rdquo; or &ldquo;Home Bazar&rdquo; — to start tracking income and expenses.
          </p>
          <button
            type="button"
            onClick={onCreateRecord}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create First Record
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {records.map((record) => {
            const stats = getRecordStats(record);
            const balancePositive = stats.balance >= 0;

            return (
              <article
                key={record.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenRecord(record.id)}
                      className="text-left focus:outline-none"
                    >
                      <h3 className="text-base font-bold text-slate-900 transition group-hover:text-indigo-600 sm:text-lg">
                        {record.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {stats.count} {stats.count === 1 ? 'entry' : 'entries'} • Created{' '}
                        {formatDateWithDay(record.createdAt.slice(0, 10), true)}
                      </p>
                    </button>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                        balancePositive
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                          : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
                      }`}
                    >
                      {stats.balance > 0 ? `+${formatBDT(stats.balance)}` : formatBDT(stats.balance)}
                    </span>
                  </div>

                  {/* Income / Expense Boxes */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                        Income
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-emerald-700 sm:text-base">
                        {formatBDT(stats.income)}
                      </span>
                    </div>
                    <div className="rounded-xl bg-rose-50/70 px-3 py-2.5">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                        Expense
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-rose-700 sm:text-base">
                        {formatBDT(stats.expense)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenRecord(record.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <span>Open Ledger</span>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRenameRecord(record)}
                      title="Rename record"
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveRecord(record)}
                      title="Archive record"
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50"
                    >
                      Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record)}
                      title="Delete record"
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
