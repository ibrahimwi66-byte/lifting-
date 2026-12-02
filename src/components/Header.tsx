import React, { useState } from 'react';
import { ActiveTab, InspectorProfile } from '../types/register';
import { PWAInstallButton } from './PWAInstallButton';

const STITCH_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrA6APBBXlMVGCM8C8esQ6S-UtBYf0Mvj-RpYSVYkV5c-FKX2_NcrxQ4Vgf9mW6OhedYAKTc9n6xzODdCuUFqK2PiOWZuy9shvnyP0z68py8i5cqbzw_s6Di7WCJV7XjLyrENjyB-TAqSJyAXMSoDj_DXcn7RJq5Re3BWvZfEgn-sIpOUbVlVrK6RlFv4PU2mWxtG_ZaUxgA4GnR9fpYXSKVQ_8LZZrXFTEEhOoeqefZ';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  entryCount: number;
  profile: InspectorProfile;
  onOpenProfile: () => void;
}

const TAB_TITLES: Record<ActiveTab, string> = {
  'new-entry': 'New Entry',
  register: 'Register',
  'export-and-share': 'Export & Share',
  activity: 'Activity',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  entryCount,
  profile,
  onOpenProfile,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'register', label: `Register (${entryCount})` },
    { id: 'export-and-share', label: 'Export & Share' },
    { id: 'activity', label: 'Activity' },
  ];

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-40 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/25 pt-safe">
      <div className="max-w-5xl mx-auto h-14 md:h-16 px-4 sm:px-6 flex items-center justify-between gap-3 md:gap-6">
        {/* Left: EntryPro Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('register')}
          className="flex items-center gap-2.5 min-w-0 text-left shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
        >
          {!imgFailed ? (
            <img
              alt="EntryPro App Logo"
              className="h-8 w-auto object-contain shrink-0 rounded-md"
              src={STITCH_LOGO_URL}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[20px]">precision_manufacturing</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-base font-bold text-primary tracking-tight whitespace-nowrap shrink-0">
              EntryPro
            </span>
            <span className="md:hidden text-xs font-semibold text-on-surface-variant truncate">
              · {TAB_TITLES[activeTab]}
            </span>
          </div>
        </button>

        {/* Center: Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary rounded ${
                  isActive
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="tabular-nums">{item.label}</span>
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: New Entry Button + Install CTA + Inspector Profile Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('new-entry')}
            className="inline-flex items-center gap-1.5 bg-primary text-on-primary text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Entry</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenProfile}
            title="Inspector defaults & profile"
            aria-label={`Inspector profile: ${profile.name}`}
            className="flex items-center gap-2 min-h-[44px] min-w-[44px] justify-end shrink-0 rounded-xl px-1.5 hover:bg-surface-container-low transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="hidden lg:inline text-xs font-semibold text-on-surface-variant whitespace-nowrap">
              {profile.name}
            </span>
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
