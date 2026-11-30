import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EquipmentEntry } from '../types/register';

export function formatEntryDateLabel(dateStr: string): string {
  if (!dateStr) return 'Today';
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  const timeStr = today.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  if (dateStr === todayStr) {
    return `Today, ${timeStr}`;
  }
  if (dateStr === yStr) {
    return `Yesterday, ${timeStr}`;
  }

  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function exportEntriesToExcel(entries: EquipmentEntry[], filenamePrefix = 'lifting-equipment-register'): string {
  const rows = entries.map((entry) => ({
    'Work Order Number': entry.workOrderNumber,
    'Date': entry.date,
    'Recorded': entry.recordedLabel,
    'Platform / Facility': entry.platform,
    'Division': entry.division,
    'Received To': entry.receivedTo,
    'Received By': entry.receivedBy,
    'Photos Attached': entry.photos.length,
    'Notes': entry.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 18 },
    { wch: 12 },
    { wch: 20 },
    { wch: 22 },
    { wch: 18 },
    { wch: 24 },
    { wch: 24 },
    { wch: 16 },
    { wch: 36 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipment Register');

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `${filenamePrefix}-${dateTag}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function exportEntriesToPdf(entries: EquipmentEntry[], filenamePrefix = 'lifting-equipment-register'): string {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  doc.setFillColor(0, 35, 111); // #00236f primary
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('EntryPro — Lifting Equipment Register', 36, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Generated: ${new Date().toLocaleString()}   |   Records: ${entries.length}`,
    36,
    48
  );

  const tableRows = entries.map((entry) => [
    entry.workOrderNumber,
    entry.date,
    entry.platform,
    entry.division,
    entry.receivedTo,
    entry.receivedBy,
    String(entry.photos.length),
  ]);

  autoTable(doc, {
    startY: 82,
    head: [[
      'Work Order #',
      'Date',
      'Platform / Facility',
      'Division',
      'Received To',
      'Received By',
      'Photos',
    ]],
    body: tableRows,
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: [11, 28, 48],
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [239, 244, 255],
    },
    margin: { left: 36, right: 36 },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `${filenamePrefix}-${dateTag}.pdf`;
  doc.save(filename);
  return filename;
}

export function buildManifestSummaryText(entries: EquipmentEntry[]): string {
  const header = `EntryPro Lifting Equipment Register (${entries.length} ${entries.length === 1 ? 'record' : 'records'})`;
  const lines = entries.slice(0, 15).map(
    (e, i) =>
      `${i + 1}. ${e.workOrderNumber} | ${e.platform} (${e.division}) -> ${e.receivedTo} | By: ${e.receivedBy} [${e.date}]`
  );
  const tail = entries.length > 15 ? `\n...and ${entries.length - 15} more records.` : '';
  return `${header}\n\n${lines.join('\n')}${tail}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback ignored
  }
  return false;
}

export function triggerExternalLink(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
