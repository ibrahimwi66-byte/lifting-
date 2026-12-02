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

function openWhatsAppDirect(text: string, recipient: string): void {
  const cleanPhone = normalizePhoneDigits(recipient);
  const encodedText = encodeURIComponent(text);

  const appSchemeUrl =
    cleanPhone.length >= 10
      ? `whatsapp://send?phone=${cleanPhone}&text=${encodedText}`
      : `whatsapp://send?text=${encodedText}`;

  const webFallbackUrl =
    cleanPhone.length >= 10
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`
      : `https://api.whatsapp.com/send?text=${encodedText}`;

  const startTime = Date.now();
  window.location.href = appSchemeUrl;

  window.setTimeout(() => {
    if (document.visibilityState === 'visible' && Date.now() - startTime < 1800) {
      window.location.href = webFallbackUrl;
    }
  }, 900);
}

function openMailDirect(recipient: string, subject: string, body: string): void {
  const mailtoUrl = `mailto:${encodeURIComponent(
    recipient
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailtoUrl;
}

function buildShareFileObject(
  subset: EquipmentEntry[],
  format: ShareFileFormat
): File {
  const safeName = format === 'pdf' ? 'Lifting_Register.pdf' : 'Lifting_Register.xlsx';

  if (format === 'pdf') {
    const lines: string[] = [
      'EntryPro - Lifting Equipment Register',
      `Records: ${subset.length}`,
      '----------------------------------------',
    ];
    subset.forEach((entry, idx) => {
      lines.push(
        `${idx + 1}. WO: ${entry.workOrderNumber || '-'} | Asset: ${entry.assetId || '-'}`
      );
      lines.push(
        `Platform: ${entry.platform || '-'} | Division: ${entry.division || '-'}`
      );
      lines.push(
        `To: ${entry.receivedTo || '-'} | By: ${entry.receivedBy || '-'}`
      );
      if (entry.notes) {
        lines.push(`Notes: ${entry.notes}`);
      }
      lines.push('');
    });

    const escapePdf = (val: string) =>
      val
        .replace(/[^\x20-\x7E]/g, '?')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(') .replace(/\)/g, '\\)');

    const ops: string[] = ['BT', '/F1 10 Tf', '40 790 Td', '14 TL'];
    lines.slice(0, 48).forEach((line, i) => {
      ops.push(i === 0 ? `(${escapePdf(line)}) Tj` : `T* (${escapePdf(line)}) Tj`);
    });
    ops.push('ET');

    const stream = ops.join('\n');
    const objs = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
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

  const escapeXml = (val: unknown) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const headers = [
    '#',
    'Date',
    'Work Order',
    'Asset ID',
    'Platform',
    'Division',
    'Received To',
    'Phone',
    'Received By',
    'Notes',
  ];

  const rows = [
    headers,
    ...subset.map((item, idx) => [
      idx + 1,
      item.date || '',
      item.workOrderNumber || '',
      item.assetId || '',
      item.platform || '',
      item.division || '',
      item.receivedTo || '',
      item.phone || '',
      item.receivedBy || '',
      item.notes || '',
    ]),
  ];

  const xmlRows = rows
    .map(
      (r) =>
        `<Row>${r
          .map((c) =>
            typeof c === 'number'
              ? `<Cell><Data ss:Type="Number">${c}</Data></Cell>` : `<Cell><Data ss:Type="String">${escapeXml(c)}</Data></Cell>`
          )
          .join('')}</Row>`
    )
    .join('');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Register">
    <Table>${xmlRows}</Table>
  </Worksheet>
</Workbook>`;

  return new File([xml], safeName, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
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
      localStorage.setItem(STORAGE_KEYS.EMAIL_
