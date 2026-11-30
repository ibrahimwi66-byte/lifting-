import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-16 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-secondary-container px-3 py-1.5 text-xs font-semibold text-on-secondary-fixed shadow-lg"
    >
      <span className="material-symbols-outlined text-[16px]">cloud_off</span>
      <span>Offline Mode — Local register data active</span>
    </div>
  );
};
