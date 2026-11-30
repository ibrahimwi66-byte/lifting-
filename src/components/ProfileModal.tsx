import React, { useState } from 'react';
import { InspectorProfile } from '../types/register';

interface ProfileModalProps {
  profile: InspectorProfile;
  onSaveProfile: (next: InspectorProfile) => void;
  onResetDemoData: () => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onSaveProfile,
  onResetDemoData,
  onClose,
}) => {
  const [name, setName] = useState(profile.name);
  const [badgeId, setBadgeId] = useState(profile.badgeId);
  const [defaultPlatform, setDefaultPlatform] = useState(profile.defaultPlatform);
  const [defaultDivision, setDefaultDivision] = useState(profile.defaultDivision);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || 'Marcus Vance',
      badgeId: badgeId.trim() || '#4892',
      defaultPlatform,
      defaultDivision: defaultDivision.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-2xl sm:rounded-2xl shadow-xl border border-outline-variant/30 p-5 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">badge</span>
            </div>
            <div>
              <h2 id="profile-modal-title" className="text-base font-bold text-on-surface">
                Inspector Defaults
              </h2>
              <p className="text-xs text-on-surface-variant">
                Pre-fill operator & site defaults on new entries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector defaults"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant" htmlFor="prof-name">
                Inspector Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant" htmlFor="prof-badge">
                Badge ID
              </label>
              <input
                id="prof-badge"
                type="text"
                value={badgeId}
                onChange={(e) => setBadgeId(e.target.value)}
                className="h-11 px-3 rounded-lg bg-surface-container-low font-mono text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant" htmlFor="prof-platform">
              Default Platform / Facility
            </label>
            <input
              id="prof-platform"
              type="text"
              value={defaultPlatform}
              onChange={(e) => setDefaultPlatform(e.target.value)}
              placeholder="Leave empty or enter platform"
              className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant" htmlFor="prof-division">
              Default Division
            </label>
            <input
              id="prof-division"
              type="text"
              value={defaultDivision}
              onChange={(e) => setDefaultDivision(e.target.value)}
              placeholder="Leave empty or enter division"
              className="h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/20">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-semibold text-on-surface-variant hover:text-error min-h-[40px] px-2 rounded-lg transition-colors"
              >
                Restore Sample Register
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                  onClose();
                }}
                className="text-xs font-bold text-error bg-error-container px-3 min-h-[40px] rounded-lg transition-colors"
              >
                Confirm Restore
              </button>
            )}

            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold shadow-sm transition-colors"
            >
              Save Defaults
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
