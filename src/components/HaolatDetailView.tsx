'use client';

import React, { useMemo } from 'react';
import type { HaolatEntry, HaolatPerson } from '../types/hishab';
import {
  formatBDT,
  formatDateWithDay,
  getHaolatEntryMeta,
  getInitials,
  getPersonHaolatNet,
} from '../utils/format';

interface HaolatDetailViewProps {
  person: HaolatPerson;
  onBack: () => void;
  onRenamePerson: (person: HaolatPerson) => void;
  onArchivePerson: (person: HaolatPerson) => void;
  onDeletePerson: (person: HaolatPerson) => void;
  onPayback: () => void;
  onAbarHaolat: () => void;
  onEditEntry: (entry: HaolatEntry) => void;
  onDeleteEntry: (entry: HaolatEntry) => void;
}

export const HaolatDetailView: React.FC<HaolatDetailViewProps> = ({
  person,
  onBack,
  onRenamePerson,
  onArchivePerson,
  onDeletePerson,
  onPayback,
  onAbarHaolat,
  onEditEntry,
  onDeleteEntry,
}) => {
  const net = getPersonHaolatNet(person);

  const sortedEntries = useMemo(() => {
    return [...person.entries].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.id.localeCompare(a.id);
    });
  }, [person.entries]);

  const bannerConfig =
    net > 0
      ? {
          wrapper: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white border-emerald-500/30',
          tag: 'PABO (RECEIVABLE)',
          amount: formatBDT(net),
          sub: `${person.personName} owes you ${formatBDT(net)}`,
        }
      : net < 0
        ? {
            wrapper: 'bg-gradient-to-br from-rose-600 to-rose-700 text-white border-rose-500/30',
            tag: 'DIBO (PAYABLE)',
            amount: formatBDT(Math.abs(net)),
            sub: `You owe ${person.personName} ${formatBDT(Math.abs(net))}`,
          }
        : {
            wrapper: 'bg-slate-900 text-white border-slate-800',
            tag: 'SETTLED',
            amount: '৳0',
            sub: `All haolat with ${person.personName} is settled`,
          };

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

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700">
              {getInitials(person.personName)}
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {person.personName}
              </h2>
              <p className="text-xs text-slate-500">
                {person.entries.length}{' '}
                {person.entries.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRenamePerson(person)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Rename
          </button>
          <button
            type="button"
            onClick={() => onArchivePerson(person)}
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            Archive
          </button>
          <button
            type="button"
            onClick={() => onDeletePerson(person)}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Colored Status Banner */}
      <div className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${bannerConfig.wrapper}`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">
              {bannerConfig.tag}
            </span>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">
              {bannerConfig.amount}
            </p>
            <p className="mt-1 text-sm text-white/85">{bannerConfig.sub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPayback}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100 sm:text-sm"
            >
              <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path d="M20 6 9 17l-5-5" />
              </svg>
              Payback / Porishodh
            </button>
            <button
              type="button"
              onClick={onAbarHaolat}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-inset ring-white/30 transition hover:bg-white/25 sm:text-sm"
            >
              + Abar Haolat
            </button>
          </div>
        </div>
      </div>

      {/* Entry History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Transaction History
          </h3>
          <span className="text-xs text-slate-500">Newest first</span>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No haolat entries yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use &ldquo;+ Abar Haolat&rdquo; or &ldquo;Payback / Porishodh&rdquo; above to log an entry.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            {sortedEntries.map((entry) => {
              const meta = getHaolatEntryMeta(entry.kind);
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/70 sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatDateWithDay(entry.date, true)}
                      </span>
                    </div>
                    <p className="truncate text-sm font-medium text-slate-800">
                      {entry.note ? entry.note : meta.englishLabel}
                    </p>
                  </div>

                  <div className="ml-auto flex items-center gap-3">
                    <span className={`text-sm font-bold sm:text-base ${meta.amountClass}`}>
                      {formatBDT(entry.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        aria-label={`Edit ${meta.label} entry`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry)}
                        aria-label={`Delete ${meta.label} entry`}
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
    </div>
  );
};
