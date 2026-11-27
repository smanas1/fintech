'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '../api/client';
import { ArchiveView } from '../components/ArchiveView';
import { HaolatDetailView } from '../components/HaolatDetailView';
import { HaolatView } from '../components/HaolatView';
import { Header, type AppTab } from '../components/Header';
import { LoginView } from '../components/LoginView';
import { MobileNav } from '../components/MobileNav';
import {
  BackupModal,
  ChangePasswordModal,
  ConfirmModal,
  HaolatEntryModal,
  NewHaolatModal,
  RecordModal,
  RenamePersonModal,
  TransactionModal,
} from '../components/Modals';
import { RecordDetailView } from '../components/RecordDetailView';
import { RecordsView } from '../components/RecordsView';
import { Toast, type ToastState, type ToastType } from '../components/Toast';
import type {
  AppData,
  AuthUser,
  HaolatEntry,
  HaolatPerson,
  RecordItem,
  TransactionItem,
} from '../types/hishab';

type ActiveModal =
  | { kind: 'create-record' }
  | { kind: 'rename-record'; record: RecordItem }
  | { kind: 'add-tx'; recordId: string }
  | { kind: 'edit-tx'; tx: TransactionItem }
  | { kind: 'new-haolat' }
  | {
      kind: 'haolat-entry';
      mode: 'payback' | 'abar' | 'edit';
      person: HaolatPerson;
      entry?: HaolatEntry;
    }
  | { kind: 'rename-person'; person: HaolatPerson }
  | { kind: 'backup' }
  | { kind: 'change-password' }
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      tone: 'danger' | 'warning' | 'primary';
      action: () => Promise<void>;
    }
  | null;

export default function HomePage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [data, setData] = useState<AppData>({ records: [], haolats: [] });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('records');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  const [modal, setModal] = useState<ActiveModal>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const resetToLogin = useCallback(
    (toastMessage?: string, toastType: ToastType = 'error') => {
      setUser(null);
      setData({ records: [], haolats: [] });
      setSelectedRecordId(null);
      setSelectedPersonId(null);
      setActiveTab('records');
      setModal(null);
      setLoadError(null);
      setLoading(false);
      setRefreshing(false);
      if (toastMessage) {
        showToast(toastMessage, toastType);
      }
    },
    [showToast]
  );

  const handleUnauthorized = useCallback(
    (err: unknown): boolean => {
      if (err instanceof ApiError && err.status === 401) {
        resetToLogin('Session expired. Please sign in again.', 'error');
        return true;
      }
      return false;
    },
    [resetToLogin]
  );

  const fetchData = useCallback(
    async (isInitial = false) => {
      if (isInitial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setLoadError(null);
      try {
        const next = await api.getData();
        setData({
          records: Array.isArray(next.records) ? next.records : [],
          haolats: Array.isArray(next.haolats) ? next.haolats : [],
        });
      } catch (err) {
        if (handleUnauthorized(err)) {
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not load Fin Tech data.';
        setLoadError(msg);
        if (!isInitial) {
          showToast(msg, 'error');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [handleUnauthorized, showToast]
  );

  useEffect(() => {
    let cancelled = false;

    const checkSession = async () => {
      setAuthChecking(true);
      try {
        const session = await api.getMe();
        if (cancelled) return;
        if (session.authenticated && session.user) {
          setUser(session.user);
          await fetchData(true);
        } else {
          setUser(null);
        }
      } catch (err) {
        if (cancelled) return;
        setUser(null);
        if (!(err instanceof ApiError && err.status === 401)) {
          showToast(
            err instanceof Error
              ? err.message
              : 'Could not verify session.',
            'error'
          );
        }
      } finally {
        if (!cancelled) {
          setAuthChecking(false);
        }
      }
    };

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [fetchData, showToast]);

  const handleLogin = async (payload: {
    username: string;
    password: string;
  }) => {
    const res = await api.login(payload);
    if (!res.authenticated || !res.user) {
      throw new Error('Authentication failed.');
    }
    setUser(res.user);
    setSelectedRecordId(null);
    setSelectedPersonId(null);
    setActiveTab('records');
    showToast(`Welcome back, ${res.user.username}`);
    await fetchData(true);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session state even if request fails
    }
    resetToLogin('Signed out', 'info');
  };

  const activeRecords = useMemo(
    () => data.records.filter((r) => !r.archived),
    [data.records]
  );
  const archivedRecords = useMemo(
    () => data.records.filter((r) => r.archived),
    [data.records]
  );
  const activeHaolats = useMemo(
    () => data.haolats.filter((p) => !p.archived),
    [data.haolats]
  );
  const archivedHaolats = useMemo(
    () => data.haolats.filter((p) => p.archived),
    [data.haolats]
  );

  const selectedRecord = useMemo(
    () => data.records.find((r) => r.id === selectedRecordId) ?? null,
    [data.records, selectedRecordId]
  );
  const selectedPerson = useMemo(
    () => data.haolats.find((p) => p.id === selectedPersonId) ?? null,
    [data.haolats, selectedPersonId]
  );

  const archiveCount = archivedRecords.length + archivedHaolats.length;

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'records') {
      setSelectedRecordId(null);
    }
    if (tab !== 'haolat') {
      setSelectedPersonId(null);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Action Handlers                                                          */
  /* ------------------------------------------------------------------------ */

  const runWithAuthCheck = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      if (handleUnauthorized(err)) return;
      throw err;
    }
  };

  const promptArchiveRecord = (record: RecordItem) => {
    setModal({
      kind: 'confirm',
      title: 'Archive Record?',
      message: `"${record.name}" will move to the Archive tab. You can restore it anytime.`,
      confirmLabel: 'Archive Record',
      tone: 'warning',
      action: () =>
        runWithAuthCheck(async () => {
          await api.updateRecord({ id: record.id, archived: true });
          await fetchData(false);
          if (selectedRecordId === record.id) setSelectedRecordId(null);
          setModal(null);
          showToast(`Archived "${record.name}"`);
        }),
    });
  };

  const promptDeleteRecord = (record: RecordItem) => {
    setModal({
      kind: 'confirm',
      title: 'Delete Record Permanently?',
      message: `This will permanently delete "${record.name}" and all ${record.transactions.length} transactions inside it. This action cannot be undone.`,
      confirmLabel: 'Delete Forever',
      tone: 'danger',
      action: () =>
        runWithAuthCheck(async () => {
          await api.deleteRecord(record.id);
          await fetchData(false);
          if (selectedRecordId === record.id) setSelectedRecordId(null);
          setModal(null);
          showToast(`Deleted "${record.name}"`);
        }),
    });
  };

  const promptDeleteTransaction = (tx: TransactionItem) => {
    setModal({
      kind: 'confirm',
      title: 'Delete Transaction?',
      message: `Remove "${tx.name}" from this ledger?`,
      confirmLabel: 'Delete',
      tone: 'danger',
      action: () =>
        runWithAuthCheck(async () => {
          await api.deleteTransaction(tx.id);
          await fetchData(false);
          setModal(null);
          showToast(`Deleted "${tx.name}"`);
        }),
    });
  };

  const promptArchivePerson = (person: HaolatPerson) => {
    setModal({
      kind: 'confirm',
      title: 'Archive Haolat Account?',
      message: `Move "${person.personName}" to Archive? You can restore this ledger later.`,
      confirmLabel: 'Archive',
      tone: 'warning',
      action: () =>
        runWithAuthCheck(async () => {
          await api.updateHaolat({ id: person.id, archived: true });
          await fetchData(false);
          if (selectedPersonId === person.id) setSelectedPersonId(null);
          setModal(null);
          showToast(`Archived "${person.personName}"`);
        }),
    });
  };

  const promptDeletePerson = (person: HaolatPerson) => {
    setModal({
      kind: 'confirm',
      title: 'Delete Person Permanently?',
      message: `This will permanently delete "${person.personName}" and all ${person.entries.length} haolat entries.`,
      confirmLabel: 'Delete Forever',
      tone: 'danger',
      action: () =>
        runWithAuthCheck(async () => {
          await api.deleteHaolat(person.id);
          await fetchData(false);
          if (selectedPersonId === person.id) setSelectedPersonId(null);
          setModal(null);
          showToast(`Deleted "${person.personName}"`);
        }),
    });
  };

  const promptDeleteHaolatEntry = (entry: HaolatEntry) => {
    setModal({
      kind: 'confirm',
      title: 'Delete Haolat Entry?',
      message: 'Remove this entry from the haolat history?',
      confirmLabel: 'Delete',
      tone: 'danger',
      action: () =>
        runWithAuthCheck(async () => {
          await api.deleteHaolatEntry(entry.id);
          await fetchData(false);
          setModal(null);
          showToast('Entry deleted');
        }),
    });
  };

  const handleRestoreRecord = async (record: RecordItem) => {
    try {
      await api.updateRecord({ id: record.id, archived: false });
      await fetchData(false);
      showToast(`Restored "${record.name}"`);
    } catch (err) {
      if (handleUnauthorized(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Could not restore record.',
        'error'
      );
    }
  };

  const handleRestoreHaolat = async (person: HaolatPerson) => {
    try {
      await api.updateHaolat({ id: person.id, archived: false });
      await fetchData(false);
      showToast(`Restored "${person.personName}"`);
    } catch (err) {
      if (handleUnauthorized(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Could not restore haolat.',
        'error'
      );
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Context-aware FAB                                                        */
  /* ------------------------------------------------------------------------ */

  const fabConfig = useMemo(() => {
    if (loading || !user) return null;
    if (activeTab === 'records') {
      if (selectedRecord && !selectedRecord.archived) {
        return {
          label: 'Add Hishab',
          onClick: () =>
            setModal({ kind: 'add-tx', recordId: selectedRecord.id }),
        };
      }
      return {
        label: 'New Record',
        onClick: () => setModal({ kind: 'create-record' }),
      };
    }
    if (activeTab === 'haolat') {
      if (selectedPerson && !selectedPerson.archived) {
        return {
          label: 'Abar Haolat',
          onClick: () =>
            setModal({
              kind: 'haolat-entry',
              mode: 'abar',
              person: selectedPerson,
            }),
        };
      }
      return {
        label: 'New Haolat',
        onClick: () => setModal({ kind: 'new-haolat' }),
      };
    }
    return null;
  }, [activeTab, loading, selectedPerson, selectedRecord, user]);

  /* ------------------------------------------------------------------------ */
  /* Auth Gate                                                                */
  /* ------------------------------------------------------------------------ */

  if (authChecking) {
    return (
      <div
        aria-label="Checking Fin Tech session"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
      >
        <div className="w-full max-w-sm space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto h-14 w-14 animate-pulse rounded-2xl bg-indigo-100" />
          <div className="mx-auto h-5 w-32 animate-pulse rounded-lg bg-slate-200" />
          <div className="mx-auto h-3 w-44 animate-pulse rounded-lg bg-slate-100" />
          <div className="space-y-3 pt-2">
            <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-10 animate-pulse rounded-xl bg-indigo-100" />
          </div>
        </div>
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView onLogin={handleLogin} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 sm:pb-12">
      <Header
        activeTab={activeTab}
        archiveCount={archiveCount}
        isRefreshing={refreshing}
        username={user.username}
        onSelectTab={handleSelectTab}
        onOpenBackup={() => setModal({ kind: 'backup' })}
        onRefresh={() => void fetchData(false)}
        onOpenChangePassword={() => setModal({ kind: 'change-password' })}
        onLogout={() => void handleLogout()}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {/* Error Retry Banner */}
        {loadError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <svg
                className="h-5 w-5 shrink-0 text-rose-600"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchData(data.records.length === 0 && data.haolats.length === 0)}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-6" aria-label="Loading Fin Tech">
            <div className="h-8 w-48 animate-pulse rounded-xl bg-slate-200" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="h-3 w-24 rounded bg-slate-200" />
                  <div className="mt-4 h-7 w-32 rounded bg-slate-200" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-5 w-40 rounded bg-slate-200" />
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="h-14 rounded-xl bg-slate-100" />
                    <div className="h-14 rounded-xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'records' &&
              (selectedRecord ? (
                <RecordDetailView
                  record={selectedRecord}
                  onBack={() => setSelectedRecordId(null)}
                  onRenameRecord={(rec) =>
                    setModal({ kind: 'rename-record', record: rec })
                  }
                  onArchiveRecord={promptArchiveRecord}
                  onAddTransaction={() =>
                    setModal({ kind: 'add-tx', recordId: selectedRecord.id })
                  }
                  onEditTransaction={(tx) =>
                    setModal({ kind: 'edit-tx', tx })
                  }
                  onDeleteTransaction={promptDeleteTransaction}
                />
              ) : (
                <RecordsView
                  records={activeRecords}
                  onOpenRecord={(id) => setSelectedRecordId(id)}
                  onCreateRecord={() => setModal({ kind: 'create-record' })}
                  onRenameRecord={(rec) =>
                    setModal({ kind: 'rename-record', record: rec })
                  }
                  onArchiveRecord={promptArchiveRecord}
                  onDeleteRecord={promptDeleteRecord}
                />
              ))}

            {activeTab === 'haolat' &&
              (selectedPerson ? (
                <HaolatDetailView
                  person={selectedPerson}
                  onBack={() => setSelectedPersonId(null)}
                  onRenamePerson={(p) =>
                    setModal({ kind: 'rename-person', person: p })
                  }
                  onArchivePerson={promptArchivePerson}
                  onDeletePerson={promptDeletePerson}
                  onPayback={() =>
                    setModal({
                      kind: 'haolat-entry',
                      mode: 'payback',
                      person: selectedPerson,
                    })
                  }
                  onAbarHaolat={() =>
                    setModal({
                      kind: 'haolat-entry',
                      mode: 'abar',
                      person: selectedPerson,
                    })
                  }
                  onEditEntry={(entry) =>
                    setModal({
                      kind: 'haolat-entry',
                      mode: 'edit',
                      person: selectedPerson,
                      entry,
                    })
                  }
                  onDeleteEntry={promptDeleteHaolatEntry}
                />
              ) : (
                <HaolatView
                  haolats={activeHaolats}
                  onOpenPerson={(id) => setSelectedPersonId(id)}
                  onCreateHaolat={() => setModal({ kind: 'new-haolat' })}
                  onRenamePerson={(p) =>
                    setModal({ kind: 'rename-person', person: p })
                  }
                  onArchivePerson={promptArchivePerson}
                  onDeletePerson={promptDeletePerson}
                />
              ))}

            {activeTab === 'archive' && (
              <ArchiveView
                archivedRecords={archivedRecords}
                archivedHaolats={archivedHaolats}
                onRestoreRecord={handleRestoreRecord}
                onDeleteRecord={promptDeleteRecord}
                onRestoreHaolat={handleRestoreHaolat}
                onDeleteHaolat={promptDeletePerson}
              />
            )}
          </>
        )}
      </main>

      {/* Context-Aware Floating Action Button */}
      {fabConfig && (
        <button
          type="button"
          onClick={fabConfig.onClick}
          className="fixed bottom-20 right-4 z-20 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-[0.98] sm:bottom-6 sm:right-6"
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
          <span>{fabConfig.label}</span>
        </button>
      )}

      <MobileNav
        activeTab={activeTab}
        archiveCount={archiveCount}
        onSelectTab={handleSelectTab}
      />

      {/* Modals */}
      {modal?.kind === 'create-record' && (
        <RecordModal
          mode="create"
          onClose={() => setModal(null)}
          onSubmit={(name) =>
            runWithAuthCheck(async () => {
              const created = await api.createRecord({ name });
              setData((prev) => ({
                ...prev,
                records: [
                  created,
                  ...prev.records.filter((r) => r.id !== created.id),
                ],
              }));
              setSelectedRecordId(null);
              setModal(null);
              showToast(`Created "${name}"`);
              await fetchData(false);
            })
          }
        />
      )}

      {modal?.kind === 'rename-record' && (
        <RecordModal
          mode="rename"
          initialName={modal.record.name}
          onClose={() => setModal(null)}
          onSubmit={(name) =>
            runWithAuthCheck(async () => {
              await api.updateRecord({ id: modal.record.id, name });
              await fetchData(false);
              setModal(null);
              showToast(`Renamed to "${name}"`);
            })
          }
        />
      )}

      {modal?.kind === 'add-tx' && (
        <TransactionModal
          onClose={() => setModal(null)}
          onSubmit={(payload) =>
            runWithAuthCheck(async () => {
              await api.createTransaction({
                recordId: modal.recordId,
                ...payload,
              });
              await fetchData(false);
              setModal(null);
              showToast(`Added "${payload.name}"`);
            })
          }
        />
      )}

      {modal?.kind === 'edit-tx' && (
        <TransactionModal
          initialTx={modal.tx}
          onClose={() => setModal(null)}
          onSubmit={(payload) =>
            runWithAuthCheck(async () => {
              await api.updateTransaction({
                id: modal.tx.id,
                ...payload,
              });
              await fetchData(false);
              setModal(null);
              showToast(`Updated "${payload.name}"`);
            })
          }
        />
      )}

      {modal?.kind === 'new-haolat' && (
        <NewHaolatModal
          existingPeople={data.haolats}
          onClose={() => setModal(null)}
          onSubmit={(payload) =>
            runWithAuthCheck(async () => {
              const res = await api.createHaolat(payload);
              await fetchData(false);
              setSelectedPersonId(null);
              setModal(null);
              showToast(
                res.merged
                  ? `Merged entry into ${payload.personName}'s ledger`
                  : `Added haolat for ${payload.personName}`
              );
            })
          }
        />
      )}

      {modal?.kind === 'haolat-entry' && (
        <HaolatEntryModal
          mode={modal.mode}
          person={modal.person}
          initialEntry={modal.entry}
          onClose={() => setModal(null)}
          onSubmit={(payload) =>
            runWithAuthCheck(async () => {
              if (modal.mode === 'edit' && modal.entry) {
                await api.updateHaolatEntry({
                  id: modal.entry.id,
                  ...payload,
                });
                showToast('Haolat entry updated');
              } else {
                await api.createHaolatEntry({
                  personId: modal.person.id,
                  ...payload,
                });
                showToast('Haolat entry added');
              }
              await fetchData(false);
              setModal(null);
            })
          }
        />
      )}

      {modal?.kind === 'rename-person' && (
        <RenamePersonModal
          initialName={modal.person.personName}
          onClose={() => setModal(null)}
          onSubmit={(personName) =>
            runWithAuthCheck(async () => {
              await api.updateHaolat({ id: modal.person.id, personName });
              await fetchData(false);
              setModal(null);
              showToast(`Renamed to "${personName}"`);
            })
          }
        />
      )}

      {modal?.kind === 'confirm' && (
        <ConfirmModal
          title={modal.title}
          message={modal.message}
          confirmLabel={modal.confirmLabel}
          tone={modal.tone}
          onClose={() => setModal(null)}
          onConfirm={modal.action}
        />
      )}

      {modal?.kind === 'backup' && (
        <BackupModal
          records={data.records}
          haolats={data.haolats}
          onClose={() => setModal(null)}
          onRestore={(payload) =>
            runWithAuthCheck(async () => {
              await api.restoreBackup(payload);
              await fetchData(false);
              setSelectedRecordId(null);
              setSelectedPersonId(null);
              setModal(null);
              showToast('Backup restored successfully');
            })
          }
        />
      )}

      {modal?.kind === 'change-password' && (
        <ChangePasswordModal
          onClose={() => setModal(null)}
          onSubmit={(payload) =>
            runWithAuthCheck(async () => {
              await api.changePassword(payload);
              setModal(null);
              showToast('Password updated');
            })
          }
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
