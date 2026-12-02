import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityView } from './components/ActivityView';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { NewEntryView } from './components/NewEntryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileModal } from './components/ProfileModal';
import { RegisterView } from './components/RegisterView';
import { DEFAULT_PROFILE, INITIAL_ACTIVITY, INITIAL_ENTRIES } from './data/seedData';
import {
  ActiveTab,
  ActivityCategory,
  ActivityLogItem,
  EquipmentEntry,
  InspectorProfile,
} from './types/register';
import {
  deleteEntryFromCloud,
  subscribeToWorkspaceEntries,
  syncEntryToCloud,
} from './utils/cloudSync';
import {
  exportEntriesToExcel,
  exportEntriesToPdf,
} from './utils/exportUtils';

const STORAGE_KEYS = {
  ENTRIES: 'entrypro_lifting_entries_v1',
  ACTIVITY: 'entrypro_lifting_activity_v1',
  PROFILE: 'entrypro_inspector_profile_v1',
  USER_SESSION: 'entrypro_active_user_session_v1',
  INSTALL_DISMISSED: 'entrypro_install_banner_dismissed_v1',
};

const SHARED_WORKSPACE_CODE = 'ENTRYPRO-SYNC';

interface UserSession {
  name: string;
  code: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const isDisplayStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const isIosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return Boolean(isDisplayStandalone || isIosStandalone);
}

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('register');
  const [newEntryModalOpen, setNewEntryModalOpen] = useState<boolean>(false);
  const [entries, setEntries] = useState<EquipmentEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.ENTRIES, INITIAL_ENTRIES)
  );
  const [activities, setActivities] = useState<ActivityLogItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.ACTIVITY, INITIAL_ACTIVITY)
  );

  const [userSession, setUserSession] = useState<UserSession>(() =>
    loadFromStorage<UserSession>(STORAGE_KEYS.USER_SESSION, {
      name: '',
      code: '',
    })
  );

  const [profile, setProfile] = useState<InspectorProfile>(() => {
    const savedProfile = loadFromStorage<InspectorProfile>(
      STORAGE_KEYS.PROFILE,
      DEFAULT_PROFILE
    );
    const savedSession = loadFromStorage<UserSession>(STORAGE_KEYS.USER_SESSION, {
      name: '',
      code: '',
    });
    return {
      ...savedProfile,
      name: savedSession.name || savedProfile.name,
    };
  });

  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(() => {
    const savedSession = loadFromStorage<UserSession>(STORAGE_KEYS.USER_SESSION, {
      name: '',
      code: '',
    });
    return !(savedSession.name.trim() && savedSession.code.trim());
  });

  const [draftUserName, setDraftUserName] = useState<string>(() => userSession.name);
  const [draftUserCode, setDraftUserCode] = useState<string>(() => userSession.code);
  const [loginError, setLoginError] = useState<string>('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEYS.INSTALL_DISMISSED, false)
  );
  const [installHelpModalOpen, setInstallHelpModalOpen] = useState<boolean>(false);

  const isSignedIn = Boolean(userSession.name.trim() && userSession.code.trim());

  const isIosDevice =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setInstallBannerDismissed(false);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallHelpModalOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    } catch {
      // Ignore quota errors if photos exceed storage
    }
  }, [entries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVITY, JSON.stringify(activities));
    } catch {
      // Ignore storage errors
    }
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      if (userSession.name.trim() && userSession.code.trim()) {
        localStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(userSession));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER_SESSION);
      }
    } catch {
      // Ignore storage errors
    }
  }, [userSession]);

  useEffect(() => {
    const unsubscribe = subscribeToWorkspaceEntries(SHARED_WORKSPACE_CODE, (cloudEntries) => {
      if (cloudEntries.length > 0) {
        setEntries(cloudEntries);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!newEntryModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNewEntryModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [newEntryModalOpen]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2800);
  }, []);

  const handleInstallClick = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          showToast('Installing EntryPro App...');
        }
        setDeferredPrompt(null);
      } catch {
        setInstallHelpModalOpen(true);
      }
      return;
    }

    setInstallHelpModalOpen(true);
  }, [deferredPrompt, showToast]);

  const handleDismissInstallBanner = useCallback(() => {
    setInstallBannerDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEYS.INSTALL_DISMISSED, JSON.stringify(true));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const recordActivity = useCallback(
    (
      category: ActivityCategory,
      title: string,
      detail: string,
      workOrderNumber?: string
    ) => {
      const now = new Date();
      const timeLabel = `Today, ${now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })}`;
      const item: ActivityLogItem = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        title,
        detail,
        workOrderNumber,
        timestamp: timeLabel,
        isoTime: now.toISOString(),
      };
      setActivities((prev) => [item, ...prev].slice(0, 60));
    },
    []
  );

  const handleOpenSignIn = useCallback(() => {
    setDraftUserName(userSession.name);
    setDraftUserCode(userSession.code);
    setLoginError('');
    setLoginModalOpen(true);
  }, [userSession]);

  const handleSignOut = useCallback(() => {
    const previousName = userSession.name;
    setNewEntryModalOpen(false);
    setProfileModalOpen(false);
    setUserSession({ name: '', code: '' });
    setDraftUserName('');
    setDraftUserCode('');
    setLoginError('');
    setLoginModalOpen(true);
    if (previousName) {
      showToast(`Signed out (${previousName})`);
    }
  }, [userSession.name, showToast]);

  const handleOpenNewEntry = useCallback(() => {
    if (!isSignedIn) {
      handleOpenSignIn();
      return;
    }
    setNewEntryModalOpen(true);
  }, [isSignedIn, handleOpenSignIn]);

  const handleSelectNavigationTab = useCallback(
    (tab: ActiveTab) => {
      if (tab === 'new-entry') {
        handleOpenNewEntry();
        return;
      }
      if (tab === 'export-and-share') {
        setActiveTab('register');
        return;
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleOpenNewEntry]
  );

  const handleSubmitSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftUserName.trim();
    const cleanCode = draftUserCode.trim();

    if (!cleanName) {
      setLoginError('Please enter your user name.');
      return;
    }
    if (!cleanCode) {
      setLoginError('Please enter your user code (numbers or letters).');
      return;
    }

    const nextSession: UserSession = {
      name: cleanName,
      code: cleanCode,
    };
    setUserSession(nextSession);
    setProfile((prev) => ({
      ...prev,
      name: cleanName,
    }));
    setLoginError('');
    setLoginModalOpen(false);
    showToast(`Signed in as ${cleanName} (${cleanCode})`);
  };

  const handleAddEntry = async (entry: EquipmentEntry) => {
    const resolvedEntry: EquipmentEntry = {
      ...entry,
      receivedBy: entry.receivedBy?.trim() || userSession.name || profile.name,
    };
    setEntries((prev) => [resolvedEntry, ...prev]);
    setNewEntryModalOpen(false);
    setActiveTab('register');
    showToast(`Saved ${resolvedEntry.workOrderNumber} · View Register`);
    try {
      await syncEntryToCloud(SHARED_WORKSPACE_CODE, resolvedEntry);
      showToast(`Saved & synced ${resolvedEntry.workOrderNumber}`);
    } catch (error: any) {
      console.error('Cloud sync failed on add:', error);
      const reason = error?.message ? ` (${error.message})` : '';
      showToast(`Saved locally only — Cloud sync failed${reason}`);
    }
  };

  const handleUpdateEntry = async (updatedEntry: EquipmentEntry) => {
    setEntries((prev) =>
      prev.map((item) => (item.id === updatedEntry.id ? updatedEntry : item))
    );
    setActiveTab('register');
    showToast(`Updated ${updatedEntry.workOrderNumber}`);
    try {
      await syncEntryToCloud(SHARED_WORKSPACE_CODE, updatedEntry);
      showToast(`Updated & synced ${updatedEntry.workOrderNumber}`);
    } catch (error: any) {
      console.error('Cloud sync failed on update:', error);
      const reason = error?.message ? ` (${error.message})` : '';
      showToast(`Updated locally only — Cloud sync failed${reason}`);
    }
  };

  const handleDeleteEntry = (id: string) => {
    const target = entries.find((e) => e.id === id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    deleteEntryFromCloud(SHARED_WORKSPACE_CODE, id).catch(console.error);
    if (target) {
      recordActivity(
        'entry',
        'Manifest Entry Removed',
        `${target.platform} · ${target.receivedTo}`,
        target.workOrderNumber
      );
      showToast(`Removed ${target.workOrderNumber}`);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllVisible = (visibleIds: string[]) => {
    setSelectedIds(visibleIds);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleDownloadExcel = (subset: EquipmentEntry[]) => {
    if (subset.length === 0) {
      showToast('No records available to export');
      return;
    }
    const filename = exportEntriesToExcel(subset);
    recordActivity(
      'export',
      'Excel Register Exported',
      `Downloaded ${filename}`
    );
    showToast(`Downloaded ${filename}`);
  };

  const handleDownloadPdf = (subset: EquipmentEntry[]) => {
    if (subset.length === 0) {
      showToast('No records available to export');
      return;
    }
    const filename = exportEntriesToPdf(subset);
    recordActivity(
      'export',
      'PDF Report Exported',
      `Downloaded ${filename}`
    );
    showToast(`Downloaded ${filename}`);
  };

  const handleDeleteActivity = (id: string) => {
    setActivities((prev) => prev.filter((item) => item.id !== id));
    showToast('Activity entry deleted');
  };

  const handleClearActivities = (category: 'all' | ActivityCategory = 'all') => {
    if (category === 'all') {
      setActivities([]);
      showToast('All activity history cleared');
    } else {
      setActivities((prev) => prev.filter((item) => item.category !== category));
      showToast(`Cleared ${category} activity history`);
    }
  };

  const handleResetDemoData = () => {
    setEntries(INITIAL_ENTRIES);
    setActivities(INITIAL_ACTIVITY);
    setSelectedIds([]);
    showToast('Sample register records restored');
  };

  const activeProfile: InspectorProfile = {
    ...profile,
    name: userSession.name || 'Guest',
  };

  const effectiveActiveTab: ActiveTab = newEntryModalOpen ? 'new-entry' : activeTab;

  return (
    <div className="min-h-dvh flex flex-col bg-surface text-on-surface">
      <Header
        activeTab={effectiveActiveTab}
        onSelectTab={handleSelectNavigationTab}
        entryCount={entries.length}
        profile={activeProfile}
        userCode={userSession.code}
        isSignedIn={isSignedIn}
        onOpenProfile={handleOpenSignIn}
        onSignOut={handleSignOut}
      />

      <div
        role="status"
        aria-live="polite"
        className={`no-print fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 transition-all duration-200 ${
          toastVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 bg-inverse-surface text-inverse-on-surface px-4 py-2 rounded-full shadow-xl max-w-[90vw]">
          <span className="material-symbols-outlined text-tertiary-fixed-dim text-[18px] shrink-0">
            check_circle
          </span>
          <span className="text-xs font-medium tracking-wide truncate">{toastMessage}</span>
        </div>
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-14 md:pt-16 pb-20 md:pb-10">
        {!isInstalled && !installBannerDismissed && (
          <div className="no-print mb-4 rounded-2xl bg-primary-container/55 border border-primary/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">install_mobile</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-on-surface truncate">
                  Install EntryPro App
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  Add to Home Screen / Desktop for quick offline field access
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="h-9 px-3.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 inline-flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                Install App
              </button>
              <button
                type="button"
                onClick={handleDismissInstallBanner}
                aria-label="Dismiss install prompt"
                className="w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'register' && (
          <RegisterView
            entries={entries}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onSelectAllVisible={handleSelectAllVisible}
            onClearSelection={handleClearSelection}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onDownloadExcel={handleDownloadExcel}
            onDownloadPdf={handleDownloadPdf}
            onAddNewClick={handleOpenNewEntry}
            onShowToast={showToast}
          />
        )}
        {activeTab === 'activity' && (
          <ActivityView
            activities={activities}
            onJumpToRegister={() => setActiveTab('register')}
            onDeleteActivity={handleDeleteActivity}
            onClearActivities={handleClearActivities}
          />
        )}
      </main>

      {installHelpModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install EntryPro App"
          onClick={() => setInstallHelpModalOpen(false)}
          className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-surface text-on-surface border border-outline-variant/30 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">install_mobile</span>
                </div>
                <div>
                  <h2 className="text-base font-bold text-on-surface">
                    Install EntryPro App
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {isIosDevice ? 'iPhone / iPad (Safari)' : 'Mobile & Desktop Browser'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInstallHelpModalOpen(false)}
                aria-label="Close install guide"
                className="w-8 h-8 rounded-lg text-on-surface-variant hover:bg-surface-container-low inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {isIosDevice ? (
              <ol className="space-y-2.5 text-xs text-on-surface leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button (<span className="font-mono">□↑</span>) in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> in the top-right corner to install the app icon.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-on-surface leading-relaxed list-decimal list-inside">
                <li>
                  Open the browser menu (<strong>⋮</strong> in Chrome/Edge).
                </li>
                <li>
                  Select <strong>Install app</strong> or <strong>Add to Home screen</strong> (or <strong>Cast, save, and share → Install page as app</strong> on desktop).
                </li>
                <li>
                  Confirm <strong>Install</strong> to launch EntryPro as a standalone app.
                </li>
              </ol>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setInstallHelpModalOpen(false)}
                className="h-9 px-4 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {loginModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sign In"
          className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitSignIn}
            className="w-full max-w-sm rounded-2xl bg-surface text-on-surface border border-outline-variant/30 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">login</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  Sign In
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Enter user name and user code (numbers or letters)
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="user-session-name"
                  className="text-xs font-semibold text-on-surface-variant"
                >
                  User Name
                </label>
                <input
                  id="user-session-name"
                  type="text"
                  autoFocus
                  value={draftUserName}
                  onChange={(e) => {
                    setDraftUserName(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="e.g. Wael Ibrahim"
                  className="h-11 px-3 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="user-session-code"
                  className="text-xs font-semibold text-on-surface-variant"
                >
                  User Code (Numbers or Letters)
                </label>
                <input
                  id="user-session-code"
                  type="text"
                  value={draftUserCode}
                  onChange={(e) => {
                    setDraftUserCode(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="e.g. ENG-104 or 20491"
                  className="h-11 px-3 rounded-xl bg-surface-container-low border border-outline-variant/30 font-mono text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-semibold text-error">{loginError}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="h-10 px-3.5 rounded-xl text-xs font-bold text-error hover:bg-error-container/40 inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  Sign Out
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                {isSignedIn && (
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(false)}
                    className="h-10 px-3.5 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">login</span>
                  Sign In
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {newEntryModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Equipment Entry"
          onClick={() => setNewEntryModalOpen(false)}
          className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-surface text-on-surface rounded-2xl shadow-2xl border border-outline-variant/30 my-auto max-h-[90dvh] overflow-y-auto p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-outline-variant/25">
              <h2 className="text-lg font-bold text-on-surface">New Entry</h2>
              <button
                type="button"
                onClick={() => setNewEntryModalOpen(false)}
                aria-label="Close New Entry modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            <NewEntryView
              profile={activeProfile}
              onAddEntry={handleAddEntry}
              onShowToast={showToast}
              onGoToRegister={() => setNewEntryModalOpen(false)}
            />
          </div>
        </div>
      )}

      <BottomNav
        activeTab={effectiveActiveTab}
        onSelectTab={handleSelectNavigationTab}
        entryCount={entries.length}
      />

      {profileModalOpen && (
        <ProfileModal
          profile={activeProfile}
          onSaveProfile={(next) => {
            setProfile(next);
            if (next.name?.trim()) {
              setUserSession((prev) => ({ ...prev, name: next.name.trim() }));
            }
            showToast('Inspector defaults updated');
          }}
          onResetDemoData={handleResetDemoData}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
