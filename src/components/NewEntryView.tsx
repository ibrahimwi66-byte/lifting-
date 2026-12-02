import React, { useEffect, useState } from 'react';
import { EquipmentEntry, InspectorProfile } from '../types/register';
import { formatEntryDateLabel } from '../utils/exportUtils';

interface NewEntryViewProps {
  profile: InspectorProfile;
  onAddEntry: (entry: EquipmentEntry) => void;
  onShowToast: (message: string) => void;
  onGoToRegister: () => void;
}

function getTodayDateInput(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const NewEntryView: React.FC<NewEntryViewProps> = ({
  profile,
  onAddEntry,
  onShowToast,
  onGoToRegister,
}) => {
  const [date, setDate] = useState<string>(getTodayDateInput());
  const [platform, setPlatform] = useState<string>('');
  const [workOrderNumber, setWorkOrderNumber] = useState<string>('');
  const [division, setDivision] = useState<string>('');
  const [receivedTo, setReceivedTo] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [receivedBy, setReceivedBy] = useState<string>(profile.name || '');
  const [notes, setNotes] = useState<string>('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastSavedWo, setLastSavedWo] = useState<string | null>(null);

  useEffect(() => {
    if (profile.name) {
      setReceivedBy(profile.name);
    }
  }, [profile.name]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remainingSlots = 3 - photos.length;
    if (remainingSlots <= 0) {
      onShowToast('Maximum of 3 equipment photos reached');
      return;
    }
    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    selectedFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) =>
            prev.length < 3 ? [...prev, reader.result as string] : prev
          );
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const generateQuickWo = () => {
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    setWorkOrderNumber(`WO-2024-${randomSuffix}`);
    setErrors((prev) => ({ ...prev, workOrderNumber: '' }));
    onShowToast('Generated work order number');
  };

  const handleClear = () => {
    setDate(getTodayDateInput());
    setPlatform('');
    setWorkOrderNumber('');
    setDivision('');
    setReceivedTo('');
    setPhone('');
    setReceivedBy(profile.name || '');
    setNotes('');
    setPhotos([]);
    setErrors({});
    setLastSavedWo(null);
    onShowToast('Form fields cleared');
  };

  const handleSave = () => {
    const resolvedPlatform = platform.trim();
    const resolvedReceivedBy = receivedBy.trim() || profile.name.trim();
    const nextErrors: Record<string, string> = {};

    if (!date) nextErrors.date = 'Select a date';
    if (!resolvedPlatform) nextErrors.platform = 'Enter a platform / facility';
    if (!workOrderNumber.trim()) nextErrors.workOrderNumber = 'Enter a Work Order Number';
    if (!division.trim()) nextErrors.division = 'Specify a division';
    if (!receivedTo.trim()) nextErrors.receivedTo = 'Enter receiving location or bay';
    if (!resolvedReceivedBy) nextErrors.receivedBy = 'Enter recipient name';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      onShowToast('Complete the highlighted required fields');
      return;
    }

    const formattedWo = workOrderNumber.trim().toUpperCase();
    const newEntry = {
      id: `entry-${Date.now()}`,
      workOrderNumber: formattedWo,
      date,
      recordedLabel: formatEntryDateLabel(date),
      platform: resolvedPlatform,
      division: division.trim(),
      receivedTo: receivedTo.trim(),
      phone: phone.trim() || undefined,
      receivedBy: resolvedReceivedBy,
      photos,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    } as EquipmentEntry;

    onAddEntry(newEntry);
    setLastSavedWo(formattedWo);
    setPlatform('');
    setWorkOrderNumber('');
    setDivision('');
    setReceivedTo('');
    setPhone('');
    setReceivedBy(profile.name || '');
    setNotes('');
    setPhotos([]);
    setErrors({});
  };

  return (
    <div className="flex flex-col w-full pb-8">
      {/* Page Title & Subtitle */}
      <div className="pt-4 pb-3 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl text-on-surface font-bold tracking-tight">
            New Entry
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Register and log lifting equipment manifest details.
          </p>
        </div>

        {lastSavedWo && (
          <button
            type="button"
            onClick={onGoToRegister}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-tertiary-container text-on-tertiary text-xs font-semibold shadow-sm hover:bg-tertiary transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>Saved {lastSavedWo} · View Register</span>
          </button>
        )}
      </div>

      {/* Form Card */}
      <div className="flex flex-col gap-4">
        <div className="bg-surface-container-lowest rounded-xl p-4 sm:p-6 shadow-sm border border-outline-variant/25 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Date Field */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label
                  className="text-xs text-on-surface-variant font-medium"
                  htmlFor="logDateInput"
                >
                  Date
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setDate(getTodayDateInput());
                    setErrors((prev) => ({ ...prev, date: '' }));
                  }}
                  className="text-[11px] font-semibold text-primary hover:underline px-1"
                >
                  Today
                </button>
              </div>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.date
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  calendar_today
                </span>
                <input
                  className="w-full bg-transparent font-mono tabular-nums text-[13px] font-medium text-on-surface outline-none"
                  id="logDateInput"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setErrors((prev) => ({ ...prev, date: '' }));
                  }}
                />
              </div>
              {errors.date && (
                <span className="text-[11px] text-error font-medium">{errors.date}</span>
              )}
            </div>

            {/* 2. Platform / Facility Field */}
            <div className="flex flex-col gap-1">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="platformInput"
              >
                Platform / Facility
              </label>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.platform
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  apartment
                </span>
                <input
                  className="w-full bg-transparent text-sm text-on-surface outline-none placeholder:text-outline"
                  id="platformInput"
                  placeholder="Enter platform or facility"
                  type="text"
                  value={platform}
                  onChange={(e) => {
                    setPlatform(e.target.value);
                    setErrors((prev) => ({ ...prev, platform: '' }));
                  }}
                />
              </div>
              {errors.platform && (
                <span className="text-[11px] text-error font-medium">{errors.platform}</span>
              )}
            </div>

            {/* 3. Work Order Number */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label
                  className="text-xs text-on-surface-variant font-medium"
                  htmlFor="woInput"
                >
                  Work Order Number
                </label>
                <button
                  type="button"
                  onClick={generateQuickWo}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline px-1"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    qr_code_scanner
                  </span>
                  Auto WO#
                </button>
              </div>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.workOrderNumber
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  receipt_long
                </span>
                <input
                  className="w-full bg-transparent font-mono tabular-nums text-[13px] text-on-surface outline-none uppercase placeholder:text-outline font-medium placeholder:normal-case"
                  id="woInput"
                  placeholder="e.g. WO-2024-XXXXX"
                  type="text"
                  value={workOrderNumber}
                  onChange={(e) => {
                    setWorkOrderNumber(e.target.value);
                    setErrors((prev) => ({ ...prev, workOrderNumber: '' }));
                  }}
                />
              </div>
              {errors.workOrderNumber && (
                <span className="text-[11px] text-error font-medium">
                  {errors.workOrderNumber}
                </span>
              )}
            </div>

            {/* 4. Division Allocation */}
            <div className="flex flex-col gap-1">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="divisionInput"
              >
                Division
              </label>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.division
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  category
                </span>
                <input
                  className="w-full bg-transparent text-sm text-on-surface outline-none placeholder:text-outline"
                  id="divisionInput"
                  placeholder="Enter division"
                  type="text"
                  value={division}
                  onChange={(e) => {
                    setDivision(e.target.value);
                    setErrors((prev) => ({ ...prev, division: '' }));
                  }}
                />
              </div>
              {errors.division && (
                <span className="text-[11px] text-error font-medium">{errors.division}</span>
              )}
            </div>

            {/* 5. Received To */}
            <div className="flex flex-col gap-1">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="receivedToInput"
              >
                Received To
              </label>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.receivedTo
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  warehouse
                </span>
                <input
                  className="w-full bg-transparent text-sm text-on-surface outline-none placeholder:text-outline"
                  id="receivedToInput"
                  placeholder="e.g. Warehouse B - Bay 14"
                  type="text"
                  value={receivedTo}
                  onChange={(e) => {
                    setReceivedTo(e.target.value);
                    setErrors((prev) => ({ ...prev, receivedTo: '' }));
                  }}
                />
              </div>
              {errors.receivedTo && (
                <span className="text-[11px] text-error font-medium">
                  {errors.receivedTo}
                </span>
              )}
            </div>

            {/* 5b. Phone Number (After Received To) */}
            <div className="flex flex-col gap-1">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="phoneInput"
              >
                Phone Number
              </label>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.phone
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  call
                </span>
                <input
                  className="w-full bg-transparent font-mono tabular-nums text-sm text-on-surface outline-none placeholder:text-outline"
                  id="phoneInput"
                  placeholder="e.g. +20 10X XXX XXXX"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                />
              </div>
              {errors.phone && (
                <span className="text-[11px] text-error font-medium">{errors.phone}</span>
              )}
            </div>

            {/* 6. Received By (Auto-filled with active user name) */}
            <div className="flex flex-col gap-1">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="receivedByInput"
              >
                Received By
              </label>
              <div
                className={`relative flex items-center bg-surface-container-low rounded-lg h-12 px-3 shadow-inner border ${
                  errors.receivedBy
                    ? 'border-error'
                    : 'border-transparent focus-within:border-primary/40'
                }`}
              >
                <span className="material-symbols-outlined text-outline text-[20px] mr-2 shrink-0">
                  person
                </span>
                <input
                  className="w-full bg-transparent text-sm text-on-surface outline-none placeholder:text-outline"
                  id="receivedByInput"
                  placeholder="Active user name"
                  type="text"
                  value={receivedBy}
                  onChange={(e) => {
                    setReceivedBy(e.target.value);
                    setErrors((prev) => ({ ...prev, receivedBy: '' }));
                  }}
                />
              </div>
              {errors.receivedBy && (
                <span className="text-[11px] text-error font-medium">
                  {errors.receivedBy}
                </span>
              )}
            </div>
          </div>

          {/* Equipment Photos (Optional) */}
          <div className="flex flex-col gap-2 pt-1 border-t border-outline-variant/20">
            <div className="flex items-center justify-between">
              <label
                className="text-xs text-on-surface-variant font-medium"
                htmlFor="photoUploadInput"
              >
                Equipment Photos{' '}
                <span className="text-outline text-[11px] font-normal">(Optional)</span>
              </label>
              <span className="text-[11px] font-mono tabular-nums text-outline font-medium">
                {photos.length} / 3 added
              </span>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <label
                className={`flex-1 min-w-[210px] flex items-center justify-center gap-2.5 h-16 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface-variant cursor-pointer transition-colors shadow-inner px-3 border border-dashed border-outline-variant ${
                  photos.length >= 3 ? 'opacity-50 pointer-events-none' : ''
                }`}
                htmlFor="photoUploadInput"
              >
                <span className="material-symbols-outlined text-[24px] text-primary shrink-0">
                  add_a_photo
                </span>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-xs text-on-surface font-semibold truncate">
                    Take photo or upload tag
                  </span>
                  <span className="text-[11px] text-outline truncate">
                    Delivery slip, serial, or manifest tag
                  </span>
                </div>
                <input
                  accept="image/*"
                  multiple
                  className="hidden"
                  id="photoUploadInput"
                  type="file"
                  onChange={handlePhotoUpload}
                />
              </label>

              <div className="flex items-center gap-2">
                {[0, 1, 2].map((slotIdx) => {
                  const photo = photos[slotIdx];
                  if (photo) {
                    return (
                      <div
                        key={slotIdx}
                        className="relative w-16 h-16 rounded-xl overflow-hidden border border-outline-variant/40 bg-surface-container-low shrink-0 group"
                      >
                        <img
                          src={photo}
                          alt={`Equipment tag ${slotIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(slotIdx)}
                          aria-label={`Remove photo ${slotIdx + 1}`}
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-on-surface/80 text-white flex items-center justify-center hover:bg-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-[13px]">close</span>
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={slotIdx}
                      className="w-16 h-16 rounded-xl bg-surface-container-low border border-dashed border-outline-variant flex flex-col items-center justify-center text-outline gap-0.5 shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]">image</span>
                      <span className="text-[10px] font-medium">Slot {slotIdx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Inspection Notes */}
          <div className="flex flex-col gap-1">
            <label
              className="text-xs text-on-surface-variant font-medium"
              htmlFor="notesInput"
            >
              Inspection / Manifest Notes{' '}
              <span className="text-outline text-[11px] font-normal">(Optional)</span>
            </label>
            <input
              id="notesInput"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="SWL rating, shackle batch, or cert reference"
              className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none shadow-inner placeholder:text-outline focus:ring-2 focus:ring-primary/25"
            />
          </div>
        </div>

        {/* Action Button Stack */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <button
            className="w-full sm:flex-1 h-14 rounded-xl bg-primary hover:bg-primary-container active:scale-[0.99] transition-all text-on-primary text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
            id="saveRegisterBtn"
            type="button"
            onClick={handleSave}
          >
            <span className="material-symbols-outlined text-[22px]">check_circle</span>
            <span className="font-bold tracking-wide">Save Equipment Entry</span>
          </button>

          <button
            className="h-12 sm:h-14 px-5 rounded-xl text-on-surface-variant text-xs font-semibold hover:text-error hover:bg-error-container/30 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            id="resetFormBtn"
            type="button"
            onClick={handleClear}
          >
            <span className="material-symbols-outlined text-[16px]">clear_all</span>
            Clear Fields
          </button>
        </div>
      </div>
    </div>
  );
};
