import React, { useMemo, useState } from 'react';
import { EquipmentEntry, ExportScope } from '../types/register';

interface ExportShareViewProps {
  entries: EquipmentEntry[];
  selectedIds: string[];
  onDownloadExcel: (subset: EquipmentEntry[]) => void;
  onDownloadPdf: (subset: EquipmentEntry[]) => void;
  onShareWhatsApp: (subset: EquipmentEntry[], recipient: string) => void;
  onShareEmail: (subset: EquipmentEntry[], recipientEmail: string) => void;
}

export const ExportShareView: React.FC<ExportShareViewProps> = ({
  entries,
  selectedIds,
  onDownloadExcel,
  onDownloadPdf,
  onShareWhatsApp,
  onShareEmail,
}) => {
  const [scope, setScope] = useState<ExportScope>(selectedIds.length > 0 ? 'selected' : 'all');
  const [fromDate, setFromDate] = useState<string>('2026-11-01');
  const [toDate, setToDate] = useState<string>('2026-11-30');
  const [whatsappRecipient, setWhatsappRecipient] = useState<string>(
    '+1 (555) 948-2201 (Platform Ops Lead)'
  );
  const [emailRecipient, setEmailRecipient] = useState<string>('dispatch@logistics.com');

  const scopedEntries = useMemo(() => {
    if (scope === 'selected') {
      return selectedIds.length > 0
        ? entries.filter((e) => selectedIds.includes(e.id))
        : [];
    }
    if (scope === 'range') {
      return entries.filter((e) => {
        if (fromDate && e.date < fromDate) return false;
        if (toDate && e.date > toDate) return false;
        return true;
      });
    }
    return entries;
  }, [entries, selectedIds, scope, fromDate, toDate]);

  return (
    <div className="flex flex-col w-full pb-8">
      {/* Header Banner Card */}
      <div className="pt-4 pb-2">
        <div className="bg-surface-container rounded-xl p-4 sm:p-5 shadow-sm flex flex-col gap-1.5 border border-outline-variant/20">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">ios_share</span>
            <h1 className="text-xl sm:text-2xl text-primary tracking-tight font-bold">
              Export &amp; Share Register
            </h1>
          </div>
          <p className="text-sm text-on-surface-variant">
            Download your lifting equipment register or send it directly.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-primary tabular-nums">
              {scopedEntries.length} {scopedEntries.length === 1 ? 'record' : 'records'} ready to
              export
            </span>

            {/* Scope Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-lg border border-outline-variant/25">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  scope === 'all'
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                All ({entries.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('selected')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  scope === 'selected'
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Selected ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('range')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  scope === 'range'
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Date Range
              </button>
            </div>
          </div>

          {scope === 'range' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 mt-1 border-t border-outline-variant/25">
              <div className="flex items-center gap-2 bg-surface-container-lowest rounded-lg px-3 h-10">
                <span className="text-xs font-semibold text-on-surface-variant shrink-0">From</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full bg-transparent font-mono text-xs text-on-surface outline-none"
                />
              </div>
              <div className="flex items-center gap-2 bg-surface-container-lowest rounded-lg px-3 h-10">
                <span className="text-xs font-semibold text-on-surface-variant shrink-0">To</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full bg-transparent font-mono text-xs text-on-surface outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-5 mt-3">
        {/* Section 1: Download Register */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-base text-on-surface font-bold">Download Register</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Download Excel Option */}
            <button
              className="w-full bg-surface-container-lowest hover:bg-surface-container-low active:scale-[0.99] transition-all rounded-xl p-4 shadow-sm flex items-center justify-between text-left border border-outline-variant/25 hover:border-primary/30 cursor-pointer disabled:opacity-50"
              type="button"
              disabled={scopedEntries.length === 0}
              onClick={() => onDownloadExcel(scopedEntries)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-tertiary-container flex items-center justify-center text-on-tertiary shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[26px]">table_view</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-base text-on-surface font-bold truncate">
                    Download Excel (.xlsx)
                  </span>
                  <span className="text-xs text-on-surface-variant truncate">
                    Complete spreadsheet table with {scopedEntries.length} records
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center shrink-0 text-primary ml-2">
                <span className="material-symbols-outlined text-[20px]">download</span>
              </div>
            </button>

            {/* Download PDF Option */}
            <button
              className="w-full bg-surface-container-lowest hover:bg-surface-container-low active:scale-[0.99] transition-all rounded-xl p-4 shadow-sm flex items-center justify-between text-left border border-outline-variant/25 hover:border-primary/30 cursor-pointer disabled:opacity-50"
              type="button"
              disabled={scopedEntries.length === 0}
              onClick={() => onDownloadPdf(scopedEntries)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-error-container flex items-center justify-center text-on-error-container shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[26px]">picture_as_pdf</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-base text-on-surface font-bold truncate">
                    Download PDF (.pdf)
                  </span>
                  <span className="text-xs text-on-surface-variant truncate">
                    Printable document report ({scopedEntries.length} records)
                  </span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center shrink-0 text-primary ml-2">
                <span className="material-symbols-outlined text-[20px]">download</span>
              </div>
            </button>
          </div>
        </section>

        {/* Section 2: Share Instantly */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-base text-on-surface font-bold">Share Instantly</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* WhatsApp Share Card */}
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/25 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[22px]">chat</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-base text-on-surface font-bold">Share via WhatsApp</span>
                  <span className="text-xs text-on-surface-variant">
                    Send register directly to WhatsApp contacts or groups
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  className="text-[11px] text-on-surface-variant font-semibold tracking-wide"
                  htmlFor="whatsapp-recipient-input"
                >
                  Recipient or Group
                </label>
                <div className="h-12 bg-surface-container-low rounded-lg px-3 flex items-center gap-2.5 shadow-inner">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant shrink-0">
                    person
                  </span>
                  <input
                    id="whatsapp-recipient-input"
                    className="w-full bg-transparent text-sm text-on-surface focus:outline-none placeholder:text-on-surface-variant"
                    placeholder="Enter phone number or field group"
                    type="text"
                    value={whatsappRecipient}
                    onChange={(e) => setWhatsappRecipient(e.target.value)}
                  />
                </div>
              </div>

              <button
                className="w-full h-12 bg-tertiary-container hover:bg-tertiary active:scale-[0.99] transition-all rounded-lg flex items-center justify-center gap-2 text-on-tertiary shadow-md mt-auto cursor-pointer disabled:opacity-50"
                type="button"
                disabled={scopedEntries.length === 0}
                onClick={() => onShareWhatsApp(scopedEntries, whatsappRecipient)}
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
                <span className="text-sm font-semibold tracking-wide">Send on WhatsApp</span>
              </button>
            </div>

            {/* Email Share Card */}
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/25 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[22px]">mail</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-base text-on-surface font-bold">Share via Email</span>
                  <span className="text-xs text-on-surface-variant">
                    Email the complete register report to your team
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  className="text-[11px] text-on-surface-variant font-semibold tracking-wide"
                  htmlFor="email-recipient-input"
                >
                  Recipient Email
                </label>
                <div className="h-12 bg-surface-container-low rounded-lg px-3 flex items-center gap-2.5 shadow-inner">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant shrink-0">
                    mail
                  </span>
                  <input
                    id="email-recipient-input"
                    className="w-full bg-transparent text-sm text-on-surface focus:outline-none placeholder:text-on-surface-variant"
                    placeholder="Enter recipient email"
                    type="email"
                    value={emailRecipient}
                    onChange={(e) => setEmailRecipient(e.target.value)}
                  />
                </div>
              </div>

              <button
                className="w-full h-12 bg-primary hover:bg-primary-container active:scale-[0.99] transition-all rounded-lg flex items-center justify-center gap-2 text-on-primary shadow-md mt-auto cursor-pointer disabled:opacity-50"
                type="button"
                disabled={scopedEntries.length === 0}
                onClick={() => onShareEmail(scopedEntries, emailRecipient)}
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
                <span className="text-sm font-semibold tracking-wide">Send Email</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
