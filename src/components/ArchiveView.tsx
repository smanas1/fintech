'use client';

import React, { useState } from 'react';
import type { HaolatPerson, RecordItem } from '../types/hishab';
import {
  formatBDT,
  formatDateWithDay,
  getInitials,
  getPersonHaolatNet,
  getRecordStats,
} from '../utils/format';

interface ArchiveViewProps {
  archivedRecords: RecordItem[];
  archivedHaolats: HaolatPerson[];
  onRestoreRecord: (record: RecordItem) => void;
  onDeleteRecord: (record: RecordItem) => void;
  onRestoreHaolat: (person: HaolatPerson) => void;
  onDeleteHaolat: (person: HaolatPerson) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  archivedRecords,
  archivedHaolats,
  onRestoreRecord,
  onDeleteRecord,
  onRestoreHaolat,
  onDeleteHaolat,
}) => {
  const [subTab, setSubTab] = useState<'records' | 'haolats'>('records');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Archive
          </h2>
          <p className="text-sm text-slate-500">
            Restore archived ledgers or permanently remove old records.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSubTab('records')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              subTab === 'records'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Records ({archivedRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('haolats')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              subTab === 'haolats'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Haolat ({archivedHaolats.length})
          </button>
        </div>
      </div>

      {subTab === 'records' ? (
        archivedRecords.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-800">
              No archived records
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Archived khata ledgers will appear here for safekeeping.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {archivedRecords.map((record) => {
              const stats = getRecordStats(record);
              return (
                <article
                  key={record.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {record.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {stats.count} {stats.count === 1 ? 'entry' : 'entries'} •{' '}
                          {formatDateWithDay(record.createdAt.slice(0, 10), true)}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                        {formatBDT(stats.balance)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-emerald-50/70 px-3 py-2 text-emerald-700">
                        Income: <span className="font-bold">{formatBDT(stats.income)}</span>
                      </div>
                      <div className="rounded-xl bg-rose-50/70 px-3 py-2 text-rose-700">
                        Expense: <span className="font-bold">{formatBDT(stats.expense)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onRestoreRecord(record)}
                      className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record)}
                      className="rounded-xl bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Delete Permanently
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : archivedHaolats.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">
            No archived haolat accounts
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Archived haolat person ledgers will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {archivedHaolats.map((person) => {
            const net = getPersonHaolatNet(person);
            return (
              <article
                key={person.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
                      {getInitials(person.personName)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {person.personName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {person.entries.length}{' '}
                        {person.entries.length === 1 ? 'entry' : 'entries'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      net > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : net < 0
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {net > 0
                      ? `Pabo ${formatBDT(net)}`
                      : net < 0
                        ? `Dibo ${formatBDT(Math.abs(net))}`
                        : 'Settled ৳0'}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onRestoreHaolat(person)}
                    className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHaolat(person)}
                    className="rounded-xl bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    Delete Permanently
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
