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
  exportEntriesToExcel,
  exportEntriesToPdf,
} from './utils/exportUtils';

const STORAGE_KEYS = {
  ENTRIES: 'entrypro_lifting_entries_v1',
  ACTIVITY: 'entrypro_lifting_activity_v1',
  PROFILE: 'entrypro_inspector_profile_v1',
  WA_RECIPIENT: 'entrypro_wa_recipient_v1',
  EMAIL_RECIPIENT: 'entrypro_email_recipient_v1',
};

const SHARED_WORKSPACE_CODE = 'ENTRYPRO-SYNC';

type ShareChannel = 'whatsapp' | 'email';
type ShareFileFormat = 'excel' | 'pdf';

interface PendingShareRequest {
  channel: ShareChannel;
  subset: EquipmentEntry[];
  recipient: string;
}

interface DownloadedReadyNotice {
  channel: ShareChannel;
  filename: string;
  recipient: string;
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

function normalizePhoneDigits(rawPhone: string): string {
  const digitsOnly = rawPhone.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.startsWith('00')) {
    return digitsOnly.slice(2);
  }
  if (digitsOnly.startsWith('01') && digitsOnly.length === 11) {
    return `20${digitsOnly.slice(1)}`;
  }
  return digitsOnly;
}

function openWhatsAppAppOnly(text: string, recipient: string): void {
  const cleanPhone = normalizePhoneDigits(recipient);
  const encodedText = encodeURIComponent(text);

  const appSchemeUrl =
    cleanPhone.length >= 10
      ? `whatsapp://send?phone=${cleanPhone}&text=${encodedText}`
      : `whatsapp://send?text=${encodedText}`;

  window.location.href = appSchemeUrl;
}

function openMailDirect(recipient: string, subject: string, body: string): void {
  const mailtoUrl = `mailto:${encodeURIComponent(
    recipient
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailtoUrl;
}

function buildPdfShareFile(subset: EquipmentEntry[]): File {
  const safeName = 'Lifting_Register.pdf';
  const escapePdf = (val: string) =>
    val
      .replace(/[^\x20-\x7E]/g, '?')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const pad = (val: string, len: number) =>
    val.length >= len ? val.slice(0, len - 1) + '.' : val.padEnd(len, ' ');

  const ops: string[] = [
    '0.07 0.24 0.44 rg',
    '36 765 540 42 re f',
    '1 1 1 rg',
    'BT /F2 14 Tf 48 788 Td (ENTRYPRO - LIFTING EQUIPMENT REGISTER) Tj ET',
    'BT /F1 9 Tf 48 773 Td (Generated Report | Total Records: ' + subset.length + ') Tj ET',
    '0.90 0.93 0.97 rg',
    '36 738 540 20 re f',
    '0.10 0.15 0.22 rg',
    'BT /F2 8 Tf 42 745 Td (' +
      escapePdf(
        `${pad('#', 4)}${pad('DATE', 12)}${pad('WORK ORDER', 15)}${pad('ASSET ID', 15)}${pad('PLATFORM', 15)}${pad('RECEIVED TO', 18)}${pad('RECEIVED BY', 16)}`
      ) +
      ') Tj ET',
    '0.75 0.80 0.86 RG 0.6 w 36 738 m 576 738 l S',
  ];

  let y = 722;
  subset.slice(0, 32).forEach((entry, idx) => {
    if (idx % 2 === 1) {
      ops.push(`0.97 0.98 0.99 rg 36 ${y - 4} 540 18 re f`);
    }
    const rowText = `${pad(String(idx + 1), 4)}${pad(entry.date || '-', 12)}${pad(
      entry.workOrderNumber || '-',
      15
    )}${pad(entry.assetId || '-', 15)}${pad(entry.platform || '-', 15)}${pad(
      entry.receivedTo || '-',
      18
    )}${pad(entry.receivedBy || '-', 16)}`;

    ops.push('0.12 0.14 0.18 rg');
    ops.push(`BT /F1 8 Tf 42 ${y} Td (${escapePdf(rowText)}) Tj ET`);
    ops.push(`0.88 0.90 0.93 RG 0.4 w 36 ${y - 4} m 576 ${y - 4} l S`);
    y -= 19;
  });

  const stream = ops.join('\n');
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objs) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new File([pdf], safeName, { type: 'application/pdf' });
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
  const [exportFormat, setExportFormat] = useState<ShareFileFormat>('excel');
  const [pendingShare, setPendingShare] = useState<PendingShareRequest | null>(null);
  const [downloadedNotice, setDownloadedNotice] = useState<DownloadedReadyNotice | null>(null);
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
    if (!newEntryModalOpen && !pendingShare && !downloadedNotice) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNewEntryModalOpen(false);
        setPendingShare(null);
        setDownloadedNotice(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [newEntryModalOpen, pendingShare, downloadedNotice]);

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

  const executeDownloadThenOpenApp = async (
    channel: ShareChannel,
    subset: EquipmentEntry[],
    recipient: string,
    format: ShareFileFormat
  ) => {
    const cleanedRecipient = recipient.trim();

    if (format === 'pdf') {
      const shareFile = buildPdfShareFile(subset);
      try {
        const navAny = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (
          typeof navigator.share === 'function' &&
          typeof navAny.canShare === 'function' &&
          navAny.canShare({ files: [shareFile] })
        ) {
          await navigator.share({
            files: [shareFile],
            title: shareFile.name,
          });
          recordActivity(
            'share',
            'PDF File Shared',
            `Shared ${shareFile.name}`
          );
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
      }

      const filename = exportEntriesToPdf(subset);
      recordActivity(
        'export',
        'PDF Downloaded for Sharing',
        `Downloaded ${filename}`
      );
      setDownloadedNotice({
        channel,
        filename,
        recipient: cleanedRecipient,
      });
      return;
    }

    // Excel files (.xlsx / .csv) are blocked by browser Web Share API,
    // so download the formatted Excel file directly and prompt user to attach it.
    const filename = exportEntriesToExcel(subset);
    recordActivity(
      'export',
      'Excel Downloaded for Sharing',
      `Downloaded ${filename}`
    );
    setDownloadedNotice({
      channel,
      filename,
      recipient: cleanedRecipient,
    });
  };

  const handleRequestShareWhatsApp = (
    subset: EquipmentEntry[],
    recipient?: string,
    format?: ShareFileFormat,
    promptForFormat = true
  ) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const resolvedRecipient = (recipient ?? waRecipient).trim();
    if (promptForFormat && !format) {
      setPendingShare({
        channel: 'whatsapp',
        subset,
        recipient: resolvedRecipient,
      });
      return;
    }
    void executeDownloadThenOpenApp(
      'whatsapp',
      subset,
      resolvedRecipient,
      format ?? exportFormat
    );
  };

  const handleRequestShareEmail = (
    subset: EquipmentEntry[],
    recipientEmail?: string,
    format?: ShareFileFormat,
    promptForFormat = true
  ) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const resolvedEmail = (recipientEmail ?? emailRecipient).trim();
    if (promptForFormat && !format) {
      setPendingShare({
        channel: 'email',
        subset,
        recipient: resolvedEmail,
      });
      return;
    }
    void executeDownloadThenOpenApp(
      'email',
      subset,
      resolvedEmail,
      format ?? exportFormat
    );
  };

  const handleConfirmPendingShare = (chosenFormat: ShareFileFormat) => {
    if (!pendingShare) return;
    const current = pendingShare;
    setExportFormat(chosenFormat);
    setPendingShare(null);
    void executeDownloadThenOpenApp(
      current.channel,
      current.subset,
      current.recipient,
      chosenFormat
    );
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
            onShareWhatsApp={(subset) =>
              handleRequestShareWhatsApp(subset, waRecipient, undefined, true)
            }
            onShareEmail={(subset) =>
              handleRequestShareEmail(subset, emailRecipient, undefined, true)
            }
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
            exportFormat={exportFormat}
            onChangeWaRecipient={setWaRecipient}
            onChangeEmailRecipient={setEmailRecipient}
            onChangeExportFormat={setExportFormat}
            onDownloadExcel={handleDownloadExcel}
            onDownloadPdf={handleDownloadPdf}
            onShareWhatsApp={(subset, recipient, format) =>
              handleRequestShareWhatsApp(subset, recipient, format ?? exportFormat, false)
            }
            onShareEmail={(subset, recipientEmail, format) =>
              handleRequestShareEmail(
                subset,
                recipientEmail,
                format ?? exportFormat,
                false
              )
            }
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

      {pendingShare && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose file format to share"
          onClick={() => setPendingShare(null)}
          className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-surface text-on-surface border border-outline-variant/30 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-on-surface">
                Choose File Format
              </h2>
              <button
                type="button"
                onClick={() => setPendingShare(null)}
                aria-label="Close format choice"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="text-xs text-on-surface-variant">
              Select file format for{' '}
              {pendingShare.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}:
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleConfirmPendingShare('excel')}
                className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/35 text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[24px] text-primary">
                  table_view
                </span>
                <span className="text-xs font-bold">Excel File</span>
              </button>

              <button
                type="button"
                onClick={() => handleConfirmPendingShare('pdf')}
                className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/35 text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[24px] text-primary">
                  picture_as_pdf
                </span>
                <span className="text-xs font-bold">PDF (.pdf)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {downloadedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="File Downloaded"
          onClick={() => setDownloadedNotice(null)}
          className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-surface text-on-surface border border-outline-variant/30 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-on-surface">
                File Downloaded
              </h2>
              <button
                type="button"
                onClick={() => setDownloadedNotice(null)}
                aria-label="Close download notice"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              Saved <strong className="text-on-surface">{downloadedNotice.filename}</strong> to your Downloads folder. Open{' '}
              {downloadedNotice.channel === 'whatsapp' ? 'WhatsApp' : 'Email'} and attach the downloaded file.
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDownloadedNotice(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const current = downloadedNotice;
                  setDownloadedNotice(null);
                  if (current.channel === 'whatsapp') {
                    openWhatsAppAppOnly(
                      `Lifting Register: ${current.filename}`,
                      current.recipient
                    );
                  } else {
                    openMailDirect(
                      current.recipient,
                      current.filename,
                      `Please find attached ${current.filename}`
                    );
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-95"
              >
                Open {downloadedNotice.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}
              </button>
            </div>
          </div>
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
