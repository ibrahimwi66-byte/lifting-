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
  const items: { id: ActiveTab; label: string; icon: string; badge?: number }[] = [
    { id: 'register', label: 'Register', icon: 'inventory_2', badge: entryCount },
    { id: 'new-entry', label: 'New Entry', icon: 'add_circle' },
    { id: 'activity', label: 'Activity', icon: 'history' },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-surface/95 backdrop-blur-md border-t border-outline-variant/25"
    >
      <div className="grid grid-cols-3 h-full max-w-md mx-auto">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">
                  {item.icon}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-primary text-on-primary text-[10px] font-bold tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
