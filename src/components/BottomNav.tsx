import React from 'react';
import { ActiveTab } from '../types/register';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  entryCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  entryCount,
}) => {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-surface/92 backdrop-blur-xl shadow-[0_-2px_12px_rgba(0,0,0,0.04)] border-t border-outline-variant/25"
    >
      <div className="grid grid-cols-4 items-center h-14 px-1">
        <button
          type="button"
          onClick={() => onSelectTab('equipment')}
          aria-current={activeTab === 'equipment' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeTab === 'equipment'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">
            {activeTab === 'equipment' ? 'post_add' : 'handyman'}
          </span>
          <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">Equipment</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('register')}
          aria-current={activeTab === 'register' ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeTab === 'register'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface font-medium'
          }`}
        >
          <div className="relative flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">table_chart</span>
            <span className="absolute -top-1 -right-4 bg-primary text-on-primary font-mono tabular-nums text-[10px] leading-none px-1.5 py-0.5 rounded-full font-bold">
              {entryCount}
            </span>
          </div>
          <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">Register</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('export-and-share')}
          aria-current={activeTab === 'export-and-share' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeTab === 'export-and-share'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">share</span>
          <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">Export & Share</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('activity')}
          aria-current={activeTab === 'activity' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
            activeTab === 'activity'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">check_circle</span>
          <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">Activity</span>
        </button>
      </div>
    </nav>
  );
};
