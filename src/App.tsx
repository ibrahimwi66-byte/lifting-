import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityView } from './components/ActivityView';
import { BottomNav } from './components/BottomNav';
import { ExportShareView } from './components/ExportShareView';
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
  buildManifestSummaryText,
  copyToClipboard,
  exportEntriesToExcel,
  exportEntriesToPdf,
  triggerExternalLink,
} from './utils/exportUtils';

const STORAGE_KEYS = {
  ENTRIES: 'entrypro_lifting_entries_v1',
  ACTIVITY: 'entrypro_lifting_activity_v1',
  PROFILE: 'entrypro_inspector_profile_v1',
  WA_RECIPIENT: 'entrypro_wa_recipient_v1',
  EMAIL_RECIPIENT: 'entrypro_email_recipient_v1',
};

const SHARED_WORKSPACE_CODE = 'ENTRYPRO-SYNC';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('register');
  const [newEntryModalOpen, setNewEntryModalOpen] = useState<boolean>(false);
  const [entries, setEntries] = useState<EquipmentEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.ENTRIES, INITIAL_ENTRIES)
  );
  const [activities, setActivities] = useState<ActivityLogItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.ACTIVITY, INITIAL_ACTIVITY)
  );
  const [profile, setProfile] = useState<InspectorProfile>(() =>
    loadFromStorage(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE)
  );
  const [waRecipient, setWaRecipient] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.WA_RECIPIENT, '')
  );
  const [emailRecipient, setEmailRecipient] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.EMAIL_RECIPIENT, '')
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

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
      localStorage.setItem(STORAGE_KEYS.WA_RECIPIENT, JSON.stringify(waRecipient));
    } catch {
      // Ignore storage errors
    }
  }, [waRecipient]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EMAIL_RECIPIENT, JSON.stringify(emailRecipient));
    } catch {
      // Ignore storage errors
    }
  }, [emailRecipient]);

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
    }, 2600);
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

  const handleOpenNewEntry = useCallback(() => {
    setNewEntryModalOpen(true);
  }, []);

  const handleSelectNavigationTab = useCallback(
    (tab: ActiveTab) => {
      if (tab === 'new-entry') {
        handleOpenNewEntry();
        return;
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleOpenNewEntry]
  );

  const handleAddEntry = async (entry: EquipmentEntry) => {
    setEntries((prev) => [entry, ...prev]);
    setNewEntryModalOpen(false);
    setActiveTab('register');
    showToast(`Saved ${entry.assetId} · View Register`);
    try {
      await syncEntryToCloud(SHARED_WORKSPACE_CODE, entry);
      showToast(`Saved & synced ${entry.assetId}`);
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
    showToast(`Updated ${updatedEntry.assetId}`);
    try {
      await syncEntryToCloud(SHARED_WORKSPACE_CODE, updatedEntry);
      showToast(`Updated & synced ${updatedEntry.assetId}`);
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
      `Downloaded ${filename} (${subset.length} ${subset.length === 1 ? 'record' : 'records'})`
    );
    showToast(`Downloaded ${filename}`);
    return filename;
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
      `Downloaded ${filename} (${subset.length} ${subset.length === 1 ? 'record' : 'records'})`
    );
    showToast(`Downloaded ${filename}`);
    return filename;
  };

  const buildAttachmentMessage = (
    subset: EquipmentEntry[],
    excelFile: string,
    pdfFile: string
  ) => {
    const baseSummary = buildManifestSummaryText(subset);
    return [
      baseSummary,
      '',
      'Exported Files Ready to Attach:',
      `- Excel Register: ${excelFile}`,
      `- PDF Report: ${pdfFile}`,
    ].join('\n');
  };

  const triggerSequentialExportsAndOpenLink = async (
    subset: EquipmentEntry[],
    onAfterExport: (excelFile: string, pdfFile: string) => void
  ) => {
    const excelFile = exportEntriesToExcel(subset);
    showToast(`Downloading ${excelFile}...`);

    window.setTimeout(() => {
      const pdfFile = exportEntriesToPdf(subset);
      showToast(`Downloading ${pdfFile}...`);

      window.setTimeout(async () => {
        await onAfterExport(excelFile, pdfFile);
      }, 450);
    }, 450);
  };

  const handleShareWhatsApp = async (subset: EquipmentEntry[], recipient?: string) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const resolvedRecipient = (recipient ?? waRecipient).trim();
    await triggerSequentialExportsAndOpenLink(subset, async (excelFile, pdfFile) => {
      const message = buildAttachmentMessage(subset, excelFile, pdfFile);
      await copyToClipboard(message);
      const digits = resolvedRecipient.replace(/[^\d]/g, '');
      const waUrl = digits
        ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`;
      triggerExternalLink(waUrl);
      recordActivity(
        'share',
        'Excel & PDF Prepared for WhatsApp',
        resolvedRecipient
          ? `Generated ${excelFile} & ${pdfFile} for ${resolvedRecipient}`
          : `Generated ${excelFile} & ${pdfFile}`,
        subset.length === 1 ? subset[0].workOrderNumber : undefined
      );
      showToast(`Excel & PDF ready — WhatsApp opened`);
    });
  };

  const handleShareEmail = async (subset: EquipmentEntry[], recipientEmail?: string) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const resolvedEmail = (recipientEmail ?? emailRecipient).trim();
    await triggerSequentialExportsAndOpenLink(subset, async (excelFile, pdfFile) => {
      const message = buildAttachmentMessage(subset, excelFile, pdfFile);
      await copyToClipboard(message);
      const subject = `EntryPro Lifting Equipment Register — Excel & PDF (${subset.length} records)`;
      const mailtoUrl = `mailto:${encodeURIComponent(
        resolvedEmail
      )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      triggerExternalLink(mailtoUrl);
      recordActivity(
        'share',
        'Excel & PDF Prepared for Email',
        resolvedEmail
          ? `Generated ${excelFile} & ${pdfFile} for ${resolvedEmail}`
          : `Generated ${excelFile} & ${pdfFile}`,
        subset.length === 1 ? subset[0].workOrderNumber : undefined
      );
      showToast(`Excel & PDF ready — Email opened`);
    });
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

  const effectiveActiveTab: ActiveTab = newEntryModalOpen ? 'new-entry' : activeTab;

  return (
    <div className="min-h-dvh flex flex-col bg-surface text-on-surface">
      <Header
        activeTab={effectiveActiveTab}
        onSelectTab={handleSelectNavigationTab}
        entryCount={entries.length}
        profile={profile}
        onOpenProfile={() => setProfileModalOpen(true)}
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
            onShareWhatsApp={(subset) => handleShareWhatsApp(subset, waRecipient)}
            onShareEmail={(subset) => handleShareEmail(subset, emailRecipient)}
            onAddNewClick={handleOpenNewEntry}
            onShowToast={showToast}
          />
        )}
        {activeTab === 'export-and-share' && (
          <ExportShareView
            entries={entries}
            selectedIds={selectedIds}
            waRecipient={waRecipient}
            emailRecipient={emailRecipient}
            onChangeWaRecipient={setWaRecipient}
            onChangeEmailRecipient={setEmailRecipient}
            onDownloadExcel={handleDownloadExcel}
            onDownloadPdf={handleDownloadPdf}
            onShareWhatsApp={handleShareWhatsApp}
            onShareEmail={handleShareEmail}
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
              profile={profile}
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
          profile={profile}
          onSaveProfile={(next) => {
            setProfile(next);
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
