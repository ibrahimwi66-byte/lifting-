import React, { useMemo, useState } from 'react';
import { ActivityCategory, ActivityLogItem } from '../types/register';

interface ActivityViewProps {
  activities: ActivityLogItem[];
  onJumpToRegister: () => void;
  onDeleteActivity: (id: string) => void;
  onClearActivities: (category: 'all' | ActivityCategory) => void;
}

export const ActivityView: React.FC<ActivityViewProps> = ({
  activities,
  onJumpToRegister,
  onDeleteActivity,
  onClearActivities,
}) => {
  const [filter, setFilter] = useState<'all' | ActivityCategory>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return activities;
    return activities.filter((item) => item.category === filter);
  }, [activities, filter]);

  const iconForCategory = (cat: ActivityCategory) => {
    if (cat === 'export') {
      return { icon: 'download_done', bg: 'bg-tertiary-container text-on-tertiary' };
    }
    if (cat === 'share') {
      return { icon: 'send', bg: 'bg-surface-container-high text-primary' };
    }
    return { icon: 'check_circle', bg: 'bg-primary-fixed text-primary' };
  };

  return (
    <div className="flex flex-col w-full pb-8">
      <div className="pt-4 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl text-on-surface font-bold tracking-tight">
            Register Activity
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Audit trail of logged equipment manifests, exports, and dispatches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1 p-1 bg-surface-container rounded-lg">
            {(['all', 'entry', 'export', 'share'] as const).map((tab) => {
              const label =
                tab === 'all'
                  ? 'All'
                  : tab === 'entry'
                    ? 'Entries'
                    : tab === 'export'
                      ? 'Exports'
                      : 'Shares';
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setFilter(tab);
                    setConfirmClear(false);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-surface-container-lowest text-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {filtered.length > 0 &&
            (!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                <span>{filter === 'all' ? 'Clear All' : 'Clear View'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearActivities(filter);
                    setConfirmClear(false);
                  }}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-bold bg-error text-on-error transition-colors whitespace-nowrap cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {filtered.map((item) => {
          const style = iconForCategory(item.category);
          return (
            <div
              key={item.id}
              className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/25 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.bg}`}
                >
                  <span className="material-symbols-outlined text-[20px]">{style.icon}</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-on-surface">{item.title}</span>
                    {item.workOrderNumber && (
                      <button
                        type="button"
                        onClick={onJumpToRegister}
                        className="font-mono tabular-nums text-xs font-bold text-primary hover:underline"
                      >
                        {item.workOrderNumber}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">{item.detail}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-on-surface-variant font-medium whitespace-nowrap tabular-nums">
                  {item.timestamp}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteActivity(item.id)}
                  aria-label={`Delete activity: ${item.title}`}
                  title="Delete activity"
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="bg-surface-container-lowest rounded-2xl p-10 text-center border border-outline-variant/25">
            <p className="text-sm font-semibold text-on-surface">
              No activity recorded in this category
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Log an entry or export the register to see events appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
