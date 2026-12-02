import React from 'react';
import { ActiveTab, InspectorProfile } from '../types/register';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  entryCount: number;
  profile: InspectorProfile;
  userCode?: string;
  isSignedIn?: boolean;
  onOpenProfile: () => void;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  entryCount,
  profile,
  userCode,
  isSignedIn = true,
  onOpenProfile,
  onSignOut,
}) => {
  const navItems: { id: ActiveTab; label: string; icon: string; badge?: number }[] = [
    { id: 'register', label: 'Register', icon: 'inventory_2', badge: entryCount },
    { id: 'new-entry', label: 'New Entry', icon: 'add_circle' },
    { id: 'activity', label: 'Activity', icon: 'history' },
  ];

  const initials = (profile.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <header className="no-print fixed top-0 inset-x-0 z-40 h-14 md:h-16 bg-surface/95 backdrop-blur-md border-b border-outline-variant/25">
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onSelectTab('register')}
          className="flex items-center gap-2.5 text-left group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-xs">
            <span className="material-symbols-outlined text-[20px]">precision_manufacturing</span>
          </div>
          <div className="leading-tight">
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-on-surface block">
              EntryPro
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant block">
              Lifting Register
            </span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-on-primary/20 text-on-primary'
                        : 'bg-surface-container text-on-surface'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {isSignedIn ? (
            <>
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Active user profile"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/25 transition-colors min-w-0"
              >
                <div className="w-7 h-7 rounded-lg bg-primary-container text-on-primary-container text-xs font-bold flex items-center justify-center shrink-0">
                  {initials || 'U'}
                </div>
                <div className="hidden sm:flex flex-col text-left leading-tight min-w-0">
                  <span className="text-xs font-semibold text-on-surface max-w-[110px] truncate">
                    {profile.name}
                  </span>
                  {userCode && (
                    <span className="text-[10px] font-mono text-on-surface-variant truncate">
                      {userCode}
                    </span>
                  )}
                </div>
              </button>

              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Sign Out"
                  title="Sign Out"
                  className="h-9 px-2.5 sm:px-3 rounded-xl bg-error-container/40 hover:bg-error-container/70 text-error text-xs font-bold inline-flex items-center gap-1 transition-colors shrink-0"
                >
                  <span className="material-symbols-outlined text-[17px]">logout</span>
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenProfile}
              className="h-9 px-3.5 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[17px]">login</span>
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
