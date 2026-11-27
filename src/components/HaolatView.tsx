'use client';

import React, { useMemo, useState } from 'react';
import type { HaolatPerson } from '../types/hishab';
import {
  formatBDT,
  formatDateWithDay,
  getInitials,
  getPersonHaolatNet,
  getPersonLastDate,
} from '../utils/format';

type HaolatFilter = 'all' | 'pabo' | 'dibo' | 'settled';

interface HaolatViewProps {
  haolats: HaolatPerson[];
  onOpenPerson: (id: string) => void;
  onCreateHaolat: () => void;
  onRenamePerson: (person: HaolatPerson) => void;
  onArchivePerson: (person: HaolatPerson) => void;
  onDeletePerson: (person: HaolatPerson) => void;
}

export const HaolatView: React.FC<HaolatViewProps> = ({
  haolats,
  onOpenPerson,
  onCreateHaolat,
  onRenamePerson,
  onArchivePerson,
  onDeletePerson,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<HaolatFilter>('all');

  const summary = useMemo(() => {
    let totalPabo = 0;
    let totalDibo = 0;
    for (const person of haolats) {
      const net = getPersonHaolatNet(person);
      if (net > 0) totalPabo += net;
      else if (net < 0) totalDibo += Math.abs(net);
    }
    return {
      totalPabo,
      totalDibo,
      netHaolat: totalPabo - totalDibo,
    };
  }, [haolats]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return haolats
      .map((person) => ({
        person,
        net: getPersonHaolatNet(person),
        lastDate: getPersonLastDate(person),
      }))
      .filter(({ person, net }) => {
        if (q && !person.personName.toLowerCase().includes(q)) return false;
        if (filter === 'pabo' && net <= 0) return false;
        if (filter === 'dibo' && net >= 0) return false;
        if (filter === 'settled' && net !== 0) return false;
        return true;
      })
      .sort((a, b) => b.lastDate.localeCompare(a.lastDate));
  }, [haolats, search, filter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Haolat Khata
          </h2>
          <p className="text-sm text-slate-500">
            Track money lent (Pabo) and borrowed (Dibo) with friends &amp; family.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateHaolat}
          className="hidden items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-700 sm:inline-flex"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Haolat
        </button>
      </div>

      {/* Summary Cards */}
      <section aria-label="Haolat summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Total Pabo (Receivable)
          </span>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
            {formatBDT(summary.totalPabo)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Money others owe you</p>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
            Total Dibo (Payable)
          </span>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
            {formatBDT(summary.totalDibo)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Money you owe others</p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            summary.netHaolat >= 0
              ? 'border-slate-800 bg-slate-900 text-white'
              : 'border-rose-200 bg-rose-600 text-white'
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
            Net Haolat
          </span>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatBDT(summary.netHaolat)}
          </p>
          <p className="mt-0.5 text-xs text-white/75">
            {summary.netHaolat > 0
              ? 'Net receivable position'
              : summary.netHaolat < 0
                ? 'Net payable position'
                : 'All balanced'}
          </p>
        </div>
      </section>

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
            placeholder="Search person name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear person search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {([
            { id: 'all', label: 'All' },
            { id: 'pabo', label: 'Pabo' },
            { id: 'dibo', label: 'Dibo' },
            { id: 'settled', label: 'Settled' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:flex-none ${
                filter === item.id
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Person Cards */}
      {filteredPeople.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {haolats.length === 0 ? 'No haolat records yet' : 'No matching people found'}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            {haolats.length === 0
              ? 'Record money you lent (Haolat Dilam) or borrowed (Haolat Nilam) to keep every taka transparent.'
              : 'Try clearing your search or switching the filter tab.'}
          </p>
          {haolats.length === 0 && (
            <button
              type="button"
              onClick={onCreateHaolat}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              + Add New Haolat
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredPeople.map(({ person, net, lastDate }) => {
            const avatarColor =
              net > 0
                ? 'bg-emerald-100 text-emerald-700'
                : net < 0
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-200 text-slate-700';

            const statusBadge =
              net > 0 ? (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  Pabo {formatBDT(net)}
                </span>
              ) : net < 0 ? (
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                  Dibo {formatBDT(Math.abs(net))}
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                  Settled ৳0
                </span>
              );

            return (
              <article
                key={person.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-indigo-200 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenPerson(person.id)}
                    className="flex min-w-0 items-center gap-3 text-left focus:outline-none"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${avatarColor}`}
                    >
                      {getInitials(person.personName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900 transition group-hover:text-indigo-600">
                        {person.personName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {person.entries.length}{' '}
                        {person.entries.length === 1 ? 'entry' : 'entries'}
                        {lastDate ? ` • Last ${formatDateWithDay(lastDate, true)}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="shrink-0">{statusBadge}</div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenPerson(person.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <span>View History</span>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRenamePerson(person)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchivePerson(person)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50"
                    >
                      Archive
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePerson(person)}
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
