export type ActiveTab = 'equipment' | 'register' | 'export-and-share' | 'activity';

export type ExportScope = 'all' | 'selected' | 'range';

export interface EquipmentEntry {
  id: string;
  workOrderNumber: string;
  date: string; // YYYY-MM-DD
  recordedLabel: string; // e.g., "Today, 09:30 AM" or "22 Oct 2024"
  platform: string;
  division: string;
  receivedTo: string;
  receivedBy: string;
  photos: string[]; // base64 data URLs
  notes?: string;
  createdAt: string;
}

export type ActivityCategory = 'entry' | 'export' | 'share';

export interface ActivityLogItem {
  id: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  workOrderNumber?: string;
  timestamp: string;
  isoTime: string;
}

export interface InspectorProfile {
  name: string;
  badgeId: string;
  defaultPlatform: string;
  defaultDivision: string;
}
