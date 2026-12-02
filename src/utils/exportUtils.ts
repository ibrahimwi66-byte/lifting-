import { EquipmentEntry } from '../types/register';

function formatTodayStamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatEntryDateLabel(dateValue?: string): string {
  if (!dateValue) {
    return formatTodayStamp();
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapePdfText(value: unknown): string {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1500);
}

export function buildManifestSummaryText(entries: EquipmentEntry[]): string {
  return entries
    .map(
      (e, idx) =>
        `${idx + 1}. WO: ${e.workOrderNumber} | Asset: ${e.assetId} | Platform: ${e.platform} | Division: ${e.division} | To: ${e.receivedTo} | By: ${e.receivedBy}`
    )
    .join('\n');
}

export async function copyToClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // Fallback below
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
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

export function exportEntriesToExcel(entries: EquipmentEntry[]): string {
  const filename = `${formatTodayStamp()}.xlsx`;

  const headers = [
    '#',
    'Date',
    'Work Order #',
    'Asset ID',
    'Platform / Facility',
    'Division',
    'Received To',
    'Phone',
    'Received By',
    'Notes',
    'Photos Count',
  ];

  const dataRows = entries.map((item, idx) => [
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
    item.photos?.length || 0,
  ]);

  const allRows = [headers, ...dataRows];
  const xmlRows = allRows
    .map((row) => {
      const cells = row
        .map((cell) => {
          if (typeof cell === 'number') {
            return `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  const spreadsheetXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Register">
    <Table>
      ${xmlRows}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([spreadsheetXml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportEntriesToPdf(entries: EquipmentEntry[]): string {
  const filename = `${formatTodayStamp()}.pdf`;

  const lines: string[] = [
    'EntryPro - Lifting Equipment Register',
    `Generated: ${new Date().toISOString()} | Records: ${entries.length}`,
    '------------------------------------------------------------',
  ];

  entries.forEach((entry, idx) => {
    lines.push(
      `${idx + 1}. WO: ${entry.workOrderNumber || '-'} | Asset: ${entry.assetId || '-'} | Date: ${entry.date || '-'}`
    );
    lines.push(
      `   Platform: ${entry.platform || '-'} | Division: ${entry.division || '-'}`
    );
    lines.push(
      `   To: ${entry.receivedTo || '-'} | By: ${entry.receivedBy || '-'} | Phone: ${entry.phone || '-'}`
    );
    if (entry.notes) {
      lines.push(`   Notes: ${entry.notes}`);
    }
    lines.push('');
  });

  const textOps: string[] = ['BT', '/F1 10 Tf', '40 790 Td', '14 TL'];
  lines.slice(0, 48).forEach((line, i) => {
    const safe = escapePdfText(line);
    if (i === 0) {
      textOps.push(`(${safe}) Tj`);
    } else {
      textOps.push(`T* (${safe}) Tj`);
    }
  });
  textOps.push('ET');

  const contentStream = textOps.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  triggerBlobDownload(blob, filename);
  return filename;
}
