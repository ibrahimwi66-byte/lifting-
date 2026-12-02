import React, { useMemo, useState } from 'react';
import { EquipmentEntry } from '../types/register';

interface ExportShareViewProps {
  entries: EquipmentEntry[];
  selectedIds: string[];
  waRecipient: string;
  emailRecipient: string;
  exportFormat: 'excel' | 'pdf';
  onChangeWaRecipient: (value: string) => void;
  onChangeEmailRecipient: (value: string) => void;
  onChangeExportFormat: (format: 'excel' | 'pdf') => void;
  onDownloadExcel: (subset: EquipmentEntry[]) => void;
  onDownloadPdf: (subset: EquipmentEntry[]) => void;
  onShareWhatsApp: (
    subset: EquipmentEntry[],
    recipient?: string,
    format?: 'excel' | 'pdf'
  ) => void;
  onShareEmail: (
    subset: EquipmentEntry[],
    recipientEmail?: string,
    format?: 'excel' | 'pdf'
  ) => void;
}

export const ExportShareView: React.FC<ExportShareViewProps> = ({
  entries,
  selectedIds,
  waRecipient,
  emailRecipient,
  exportFormat,
  onChangeWaRecipient,
  onChangeEmailRecipient,
  onChangeExportFormat,
  onDownloadExcel,
  onDownloadPdf,
  onShareWhatsApp,
  onShareEmail,
}) => {
  const [scope, setScope] = useState<'all' | 'selected'>(
    selectedIds.length > 0 ? 'selected' : 'all'
  );

  const targetEntries = useMemo(() => {
    if (scope === 'selected' && selectedIds.length > 0) {
      return entries.filter((e) => selectedIds.includes(e.id));
    }
    return entries;
  }, [entries, scope, selectedIds]);

  const photoCount = useMemo(
    () => targetEntries.reduce((acc, item) => acc + (item.photos?.length || 0), 0),
    [targetEntries]
  );

  return (
    <div className="py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Export & Share
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Generate spreadsheet registers, printable PDF reports, or instant dispatch files.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-surface-container-low p-1 border border-outline-variant/25 self-start">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              scope === 'all'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Register ({entries.length})
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => setScope('selected')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              scope === 'selected'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Selected ({selectedIds.length})
          </button>
        </div>
      </div>

      {/* Scope Summary Banner */}
      <div className="grid grid-cols-3 gap-3 bg-surface-container-low/70 border border-outline-variant/25 rounded-2xl p-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Export Scope
          </div>
          <div className="text-lg font-bold text-on-surface tabular-nums mt-0.5">
            {targetEntries.length} {targetEntries.length === 1 ? 'Entry' : 'Entries'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Attached Photos
          </div>
          <div className="text-lg font-bold text-on-surface tabular-nums mt-0.5">
            {photoCount}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Selected File Type
          </div>
          <div className="text-sm font-bold text-primary mt-1.5">
            {exportFormat === 'pdf' ? 'PDF (.pdf)' : 'Excel (.xlsx)'}
          </div>
        </div>
      </div>

      {/* Export Files Section */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
          Download Files
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onDownloadExcel(targetEntries)}
            className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/25 text-left transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">table_view</span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-on-surface">Download Excel (.xlsx)</div>
                <div className="text-xs text-on-surface-variant truncate mt-0.5">
                  Structured spreadsheet for asset & work order tracking
                </div>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant shrink-0">
              download
            </span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadPdf(targetEntries)}
            className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/25 text-left transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-on-surface">Download PDF Report</div>
                <div className="text-xs text-on-surface-variant truncate mt-0.5">
                  Clean handover & inspection summary ready to print
                </div>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant shrink-0">
              download
            </span>
          </button>
        </div>
      </section>

      {/* Share Instantly Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Share File (Download First, Then Attach)
          </h2>

          <div
            role="group"
            aria-label="Choose file format to share"
            className="inline-flex rounded-xl bg-surface-container-low p-1 border border-outline-variant/30"
          >
            <button
              type="button"
              onClick={() => onChangeExportFormat('excel')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                exportFormat === 'excel'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => onChangeExportFormat('pdf')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                exportFormat === 'pdf'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              PDF (.pdf)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* WhatsApp Card */}
          <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">chat</span>
              </div>
              <div>
                <div className="text-sm font-bold text-on-surface">Share via WhatsApp</div>
                <div className="text-xs text-on-surface-variant">
                  Downloads {exportFormat === 'pdf' ? 'PDF' : 'Excel'} file first, then opens WhatsApp
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="wa-recipient"
                className="block text-xs font-semibold text-on-surface-variant mb-1"
              >
                Recipient WhatsApp Number (optional)
              </label>
              <input
                id="wa-recipient"
                type="tel"
                value={waRecipient}
                onChange={(e) => onChangeWaRecipient(e.target.value)}
                placeholder="Enter WhatsApp number with country code..."
                className="w-full rounded-xl bg-surface border border-outline-variant/40 px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-2 focus:outline-primary"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onShareWhatsApp(targetEntries, waRecipient.trim(), exportFormat)
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold py-2.5 px-4 hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              <span>
                Share {exportFormat === 'pdf' ? 'PDF' : 'Excel'} via WhatsApp
              </span>
            </button>
          </div>

          {/* Email Card */}
          <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/25 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">mail</span>
              </div>
              <div>
                <div className="text-sm font-bold text-on-surface">Share via Email</div>
                <div className="text-xs text-on-surface-variant">
                  Downloads {exportFormat === 'pdf' ? 'PDF' : 'Excel'} file first, then opens mail app
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="email-recipient"
                className="block text-xs font-semibold text-on-surface-variant mb-1"
              >
                Recipient Email Address (optional)
              </label>
              <input
                id="email-recipient"
                type="email"
                value={emailRecipient}
                onChange={(e) => onChangeEmailRecipient(e.target.value)}
                placeholder="Enter recipient email address..."
                className="w-full rounded-xl bg-surface border border-outline-variant/40 px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-2 focus:outline-primary"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onShareEmail(targetEntries, emailRecipient.trim(), exportFormat)
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold py-2.5 px-4 hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[18px]">forward_to_inbox</span>
              <span>
                Share {exportFormat === 'pdf' ? 'PDF' : 'Excel'} via Email
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
