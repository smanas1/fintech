'use client';

import React from 'react';
import type { AppTab } from './Header';

interface MobileNavProps {
  activeTab: AppTab;
  archiveCount: number;
  onSelectTab: (tab: AppTab) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  archiveCount,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md sm:hidden"
    >
      <div className="grid grid-cols-3">
        <button
          type="button"
          onClick={() => onSelectTab('records')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
            activeTab === 'records'
              ? 'text-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={activeTab === 'records' ? 2.2 : 1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          </svg>
          <span>Records</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('haolat')}
          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
            activeTab === 'haolat'
              ? 'text-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={activeTab === 'haolat' ? 2.2 : 1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Haolat</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('archive')}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
            activeTab === 'archive'
              ? 'text-indigo-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={activeTab === 'archive' ? 2.2 : 1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="20" height="5" x="2" y="3" rx="1" />
              <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
              <path d="M10 12h4" />
            </svg>
            {archiveCount > 0 && (
              <span className="absolute -right-2.5 -top-1 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
                {archiveCount}
              </span>
            )}
          </div>
          <span>Archive</span>
        </button>
      </div>
    </nav>
  );
};
