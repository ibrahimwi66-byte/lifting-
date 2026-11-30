import React, { useMemo, useState } from 'react';
import { EquipmentEntry } from '../types/register';

interface RegisterViewProps {
  entries: EquipmentEntry[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAllVisible: (visibleIds: string[]) => void;
  onClearSelection: () => void;
  onUpdateEntry: (updated: EquipmentEntry) => void;
  onDeleteEntry: (id: string) => void;
  onDownloadExcel: (subset: EquipmentEntry[]) => void;
  onDownloadPdf: (subset: EquipmentEntry[]) => void;
  onShareWhatsApp: (subset: EquipmentEntry[]) => void;
  onShareEmail: (subset: EquipmentEntry[]) => void;
  onAddNewClick: () => void;
  onShowToast: (message: string) => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({
  entries,
  selectedIds,
  onToggleSelect,
  onSelectAllVisible,
  onClearSelection,
  onUpdateEntry,
  onDeleteEntry,
  onDownloadExcel,
  onDownloadPdf,
  onShareWhatsApp,
  onShareEmail,
  onAddNewClick,
  onShowToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [activeEntry, setActiveEntry] = useState<EquipmentEntry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<EquipmentEntry | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return entries;
    return entries.filter((entry) => {
      return (
        entry.workOrderNumber.toLowerCase().includes(q) ||
        entry.platform.toLowerCase().includes(q) ||
        entry.division.toLowerCase().includes(q) ||
        entry.receivedTo.toLowerCase().includes(q) ||
        entry.receivedBy.toLowerCase().includes(q) ||
        entry.recordedLabel.toLowerCase().includes(q)
      );
    });
  }, [entries, searchQuery]);

  const targetSubset = useMemo(() => {
    if (selectedIds.length > 0) {
      return entries.filter((e) => selectedIds.includes(e.id));
    }
    return filteredEntries;
  }, [entries, filteredEntries, selectedIds]);

  const openModal = (entry: EquipmentEntry) => {
    setActiveEntry(entry);
    setEditDraft(entry);
    setIsEditing(false);
    setConfirmDeleteId(null);
  };

  const closeModal = () => {
    setActiveEntry(null);
    setEditDraft(null);
    setIsEditing(false);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;
    onUpdateEntry(editDraft);
    setActiveEntry(editDraft);
    setIsEditing(false);
  };

  const handlePrintSingleSlip = () => {
    onShowToast('Preparing printable manifest slip...');
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const allVisibleSelected =
    filteredEntries.length > 0 &&
    filteredEntries.every((item) => selectedIds.includes(item.id));

  return (
    <div className="flex flex-col w-full pb-12">
      {/* Operational Registry Sub-Header Strip */}
      <section className="pt-4 pb-2 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl text-on-surface font-bold tracking-tight">
              Lifting Equipment Register
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant font-medium tabular-nums">
              {entries.length} {entries.length === 1 ? 'Entry' : 'Entries'} Saved
              {selectedIds.length > 0 ? ` · ${selectedIds.length} selected` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (selectMode) {
                  setSelectMode(false);
                  onClearSelection();
                } else {
                  setSelectMode(true);
                }
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                selectMode
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {selectMode ? 'check_box' : 'checklist'}
              </span>
              <span>{selectMode ? 'Done Selecting' : 'Select Rows'}</span>
            </button>

            <button
              type="button"
              onClick={onAddNewClick}
              className="min-h-[40px] px-3.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>New Entry</span>
            </button>
          </div>
        </div>

        {/* 2x2 Action Strip (4 across on sm+) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-0.5">
          <button
            type="button"
            id="btn-export-excel"
            onClick={() => onDownloadExcel(targetSubset)}
            className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary">table_view</span>
            <span>Download Excel</span>
          </button>

          <button
            type="button"
            id="btn-export-pdf"
            onClick={() => onDownloadPdf(targetSubset)}
            className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-error">picture_as_pdf</span>
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={() => onShareWhatsApp(targetSubset)}
            className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-3 rounded-lg bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-on-tertiary-container">
              chat
            </span>
            <span>Share WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={() => onShareEmail(targetSubset)}
            className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-3 rounded-lg bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">mail</span>
            <span>Share Email</span>
          </button>
        </div>
      </section>

      {/* Search & Fast-Filtering Controls */}
      <section className="sticky top-14 md:top-16 z-30 bg-surface/95 backdrop-blur-md py-2.5 flex flex-col gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        <div className="relative flex items-center w-full">
          <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
            search
          </span>
          <input
            className="w-full bg-surface-container-lowest text-on-surface text-sm pl-10 pr-10 py-2.5 min-h-[44px] rounded-xl shadow-sm border border-outline-variant/25 focus:outline-none focus:bg-surface-container-low focus:border-primary/40 transition-all"
            id="manifest-search-input"
            placeholder="Search WO#, Platform, Receiver..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {selectMode && filteredEntries.length > 0 && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                if (allVisibleSelected) {
                  onClearSelection();
                } else {
                  onSelectAllVisible(filteredEntries.map((item) => item.id));
                }
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary bg-primary-fixed/60 hover:bg-primary-fixed whitespace-nowrap shrink-0"
            >
              {allVisibleSelected ? 'Deselect All' : 'Select All'}
            </button>
          </div>
        )}
      </section>

      {/* Recorded Manifest Register Ledger Cards List */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2"
        id="manifest-ledger-list"
      >
        {filteredEntries.map((entry) => {
          const isSelected = selectedIds.includes(entry.id);
          return (
            <article
              key={entry.id}
              onClick={() => {
                if (selectMode) {
                  onToggleSelect(entry.id);
                } else {
                  openModal(entry);
                }
              }}
              className={`bg-surface-container-lowest rounded-xl p-4 shadow-sm border transition-all cursor-pointer flex flex-col gap-2.5 ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-outline-variant/30 hover:border-primary/40 hover:shadow-md'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {selectMode && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(entry.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${entry.workOrderNumber}`}
                      className="w-4 h-4 accent-primary rounded cursor-pointer"
                    />
                  )}
                  <span className="font-mono tabular-nums text-base text-primary font-bold truncate">
                    {entry.workOrderNumber}
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant font-medium whitespace-nowrap tabular-nums">
                  {entry.recordedLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs border-t border-outline-variant/20 pt-2.5">
                <div className="min-w-0">
                  <span className="text-[11px] text-on-surface-variant block font-medium">
                    Platform / Facility
                  </span>
                  <span className="font-semibold text-on-surface truncate block">
                    {entry.platform}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] text-on-surface-variant block font-medium">
                    Division
                  </span>
                  <span className="font-semibold text-on-surface truncate block">
                    {entry.division}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] text-on-surface-variant block font-medium">
                    Received To
                  </span>
                  <span className="font-semibold text-on-surface truncate block">
                    {entry.receivedTo}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] text-on-surface-variant block font-medium">
                    Received By
                  </span>
                  <span className="font-semibold text-on-surface truncate block">
                    {entry.receivedBy}
                  </span>
                </div>
              </div>

              {(entry.photos.length > 0 || entry.notes) && (
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-on-surface-variant border-t border-outline-variant/15">
                  <span className="truncate">
                    {entry.notes ? entry.notes : 'Equipment tag attached'}
                  </span>
                  {entry.photos.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-primary shrink-0">
                      <span className="material-symbols-outlined text-[14px]">photo_camera</span>
                      {entry.photos.length}
                    </span>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {filteredEntries.length === 0 && (
          <div className="md:col-span-2 flex flex-col items-center justify-center py-12 px-4 text-center bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/25">
            <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mb-3 text-primary">
              <span className="material-symbols-outlined text-[28px]">search_off</span>
            </div>
            <h3 className="text-base text-on-surface font-semibold">No matching records</h3>
            <p className="text-xs text-on-surface-variant max-w-xs mt-1">
              Try searching by Work Order number, facility, or receiver name.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
            >
              Clear Search
            </button>
          </div>
        )}
      </section>

      {/* Floating Bulk Export Bar when rows are selected */}
      {selectedIds.length > 0 && (
        <div className="no-print fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg bg-inverse-surface text-inverse-on-surface rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono tabular-nums text-xs font-bold bg-primary text-on-primary px-2 py-0.5 rounded-md">
              {selectedIds.length}
            </span>
            <span className="text-xs font-semibold truncate">Selected for export</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onDownloadExcel(targetSubset)}
              className="px-2.5 py-1.5 rounded-lg bg-tertiary-container text-on-tertiary text-xs font-semibold hover:opacity-90"
            >
              Excel
            </button>
            <button
              type="button"
              onClick={() => onDownloadPdf(targetSubset)}
              className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:opacity-90"
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => {
                onClearSelection();
                setSelectMode(false);
              }}
              aria-label="Clear selection"
              className="p-1.5 rounded-lg text-inverse-on-surface/80 hover:text-white"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>
      )}

      {/* Detail Inspection Bottom Sheet / Modal */}
      {activeEntry && editDraft && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-wo"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-2xl sm:rounded-2xl shadow-2xl border border-outline-variant/30 p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto">
            <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/20 pb-3">
              <div>
                <span className="text-[11px] font-semibold text-on-surface-variant block">
                  Manifest Record
                </span>
                <h2
                  id="detail-modal-wo"
                  className="font-mono tabular-nums text-lg font-bold text-primary"
                >
                  {activeEntry.workOrderNumber}
                </h2>
                <span className="text-xs text-on-surface-variant">
                  {activeEntry.recordedLabel} · {activeEntry.date}
                </span>
              </div>

              <div className="no-print flex items-center gap-1">
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="min-h-[40px] px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close detail sheet"
                  className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            {!isEditing ? (
              <>
                <div className="grid grid-cols-2 gap-3 text-sm bg-surface-container-low/70 rounded-xl p-3.5">
                  <div>
                    <span className="text-[11px] text-on-surface-variant block font-medium">
                      Platform / Facility
                    </span>
                    <span className="font-semibold text-on-surface">{activeEntry.platform}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-on-surface-variant block font-medium">
                      Division
                    </span>
                    <span className="font-semibold text-on-surface">{activeEntry.division}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-on-surface-variant block font-medium">
                      Received To
                    </span>
                    <span className="font-semibold text-on-surface">{activeEntry.receivedTo}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-on-surface-variant block font-medium">
                      Received By
                    </span>
                    <span className="font-semibold text-on-surface">{activeEntry.receivedBy}</span>
                  </div>
                </div>

                {activeEntry.notes && (
                  <div className="text-xs text-on-surface-variant bg-surface-container-low/50 rounded-xl p-3">
                    <span className="font-semibold text-on-surface block mb-0.5">
                      Inspection Notes
                    </span>
                    {activeEntry.notes}
                  </div>
                )}

                {activeEntry.photos.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold text-on-surface-variant block mb-1.5">
                      Attached Equipment Photos ({activeEntry.photos.length})
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {activeEntry.photos.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`${activeEntry.workOrderNumber} equipment ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-xl border border-outline-variant/30"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/20">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrintSingleSlip}
                      className="min-h-[42px] px-3.5 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high inline-flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">print</span>
                      Print Slip
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareWhatsApp([activeEntry])}
                      className="min-h-[42px] px-3.5 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high inline-flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px] text-on-tertiary-container">
                        chat
                      </span>
                      WhatsApp
                    </button>
                  </div>

                  {confirmDeleteId !== activeEntry.id ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeEntry.id)}
                      className="min-h-[42px] px-3 rounded-xl text-xs font-semibold text-error hover:bg-error-container/50 inline-flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteEntry(activeEntry.id);
                        closeModal();
                      }}
                      className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold bg-error text-on-error inline-flex items-center gap-1"
                    >
                      Confirm Delete
                    </button>
                  )}
                </div>
              </>
            ) : (
              <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Work Order Number
                    </label>
                    <input
                      type="text"
                      value={editDraft.workOrderNumber}
                      onChange={(e) =>
                        setEditDraft({
                          ...editDraft,
                          workOrderNumber: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-11 px-3 rounded-lg bg-surface-container-low font-mono text-sm text-on-surface outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">Date</label>
                    <input
                      type="date"
                      value={editDraft.date}
                      onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                      className="h-11 px-3 rounded-lg bg-surface-container-low font-mono text-sm text-on-surface outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Platform / Facility
                    </label>
                    <input
                      type="text"
                      value={editDraft.platform}
                      onChange={(e) => setEditDraft({ ...editDraft, platform: e.target.value })}
                      placeholder="Enter platform or facility"
                      className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Division
                    </label>
                    <input
                      type="text"
                      value={editDraft.division}
                      onChange={(e) => setEditDraft({ ...editDraft, division: e.target.value })}
                      className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Received To
                    </label>
                    <input
                      type="text"
                      value={editDraft.receivedTo}
                      onChange={(e) => setEditDraft({ ...editDraft, receivedTo: e.target.value })}
                      className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-on-surface-variant">
                      Received By
                    </label>
                    <input
                      type="text"
                      value={editDraft.receivedBy}
                      onChange={(e) => setEditDraft({ ...editDraft, receivedBy: e.target.value })}
                      className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Notes</label>
                  <input
                    type="text"
                    value={editDraft.notes || ''}
                    onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                    className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditDraft(activeEntry);
                    }}
                    className="h-11 px-4 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-11 px-5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
