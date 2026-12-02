import { EquipmentEntry } from '../types/register';

type EntryWithOptionalLinks = EquipmentEntry & {
  photoUrl?: string;
  photoUrls?: string[];
  imageUrl?: string;
  images?: string[];
};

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

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

export function getEntryPhotoSources(item: EquipmentEntry): string[] {
  const extended = item as EntryWithOptionalLinks;
  const rawList: string[] = [];

  if (Array.isArray(item.photos)) {
    rawList.push(...item.photos);
  }
  if (Array.isArray(extended.photoUrls)) {
    rawList.push(...extended.photoUrls);
  }
  if (Array.isArray(extended.images)) {
    rawList.push(...extended.images);
  }
  if (typeof extended.photoUrl === 'string') {
    rawList.push(extended.photoUrl);
  }
  if (typeof extended.imageUrl === 'string') {
    rawList.push(extended.imageUrl);
  }

  const seen = new Set<string>();
  const cleanList: string[] = [];

  for (const entry of rawList) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    cleanList.push(trimmed);
  }

  return cleanList;
}

function getEntryPhotoSummary(item: EquipmentEntry): string {
  const sources = getEntryPhotoSources(item);
  if (sources.length === 0) return 'No Photo';
  return sources
    .map((src, idx) =>
      src.startsWith('data:image/') ? `Attached Photo ${idx + 1}` : src
    )
    .join(' | ');
}

export function buildManifestSummaryText(entries: EquipmentEntry[]): string {
  return entries
    .map((e, idx) => {
      const photos = getEntryPhotoSummary(e);
      return `${idx + 1}. WO: ${e.workOrderNumber} | Asset: ${e.assetId} | Platform: ${e.platform} | Division: ${e.division} | To: ${e.receivedTo} | By: ${e.receivedBy} | Photos: ${photos}`;
    })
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
  const filename = `${formatTodayStamp()}.xls`;

  const rowsHtml = entries
    .map((item, idx) => {
      const sources = getEntryPhotoSources(item);
      const urlSources = sources.filter(
        (src) => src.startsWith('http://') || src.startsWith('https://')
      );
      const dataSourcesCount = sources.filter((src) =>
        src.startsWith('data:image/')
      ).length;

      let photoCellHtml = '<span style="color:#64748b;">No Photo</span>';

      if (urlSources.length > 0 && dataSourcesCount > 0) {
        const linksPart = urlSources
          .map(
            (u, i) =>
              `<div><a href="${escapeHtml(u)}">Photo Link ${i + 1}</a></div>`
          )
          .join('');
        photoCellHtml = `${linksPart}<div>${dataSourcesCount} Local Photo(s)</div>`;
      } else if (urlSources.length > 0) {
        photoCellHtml = urlSources
          .map(
            (u, i) =>
              `<div><a href="${escapeHtml(u)}">Photo Link ${i + 1} (${escapeHtml(u)})</a></div>`
          )
          .join('');
      } else if (dataSourcesCount > 0) {
        photoCellHtml = `<strong>Attached (${dataSourcesCount} ${
          dataSourcesCount === 1 ? 'Photo' : 'Photos'
        })</strong>`;
      }

      return `<tr style="height:30px;">
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(item.date || '')}</td>
        <td style="font-weight:bold;">${escapeHtml(item.workOrderNumber || '')}</td>
        <td>${escapeHtml(item.assetId || '')}</td>
        <td>${escapeHtml(item.platform || '')}</td>
        <td>${escapeHtml(item.division || '')}</td>
        <td>${escapeHtml(item.receivedTo || '')}</td>
        <td>${escapeHtml(item.phone || '')}</td>
        <td>${escapeHtml(item.receivedBy || '')}</td>
        <td>${escapeHtml(item.notes || '')}</td>
        <td style="text-align:center;">${sources.length}</td>
        <td>${photoCellHtml}</td>
      </tr>`;
    })
    .join('');

  const htmlTable = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <style>
    table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 11pt; }
    th { background-color: #1e3a5f; color: #ffffff; font-weight: bold; padding: 8px 10px; border: 1px solid #1e3a5f; text-align: left; }
    td { padding: 6px 8px; border: 1px solid #cbd5e1; vertical-align: middle; }
    tr:nth-child(even) td { background-color: #f8fafc; }
  </style>
</head>
<body>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Date</th>
        <th>Work Order #</th>
        <th>Asset ID</th>
        <th>Platform / Facility</th>
        <th>Division</th>
        <th>Received To</th>
        <th>Phone</th>
        <th>Received By</th>
        <th>Notes</th>
        <th>Photos Count</th>
        <th>Attached Photos</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', htmlTable], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportEntriesToPdf(entries: EquipmentEntry[]): string {
  const filename = `${formatTodayStamp()}.pdf`;
  const generatedLabel = new Date().toLocaleString('en-GB');

  const rowsHtml = entries
    .map((entry, idx) => {
      const sources = getEntryPhotoSources(entry);
      const photosHtml =
        sources.length > 0
          ? `<div class="photos-grid">${sources
              .map((src, pIdx) => {
                const isHttp =
                  src.startsWith('http://') || src.startsWith('https://');
                return `<div class="photo-card">
                  <img src="${escapeHtml(src)}" alt="Photo ${pIdx + 1}" />
                  ${
                    isHttp
                      ? `<a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">Open Link ${pIdx + 1}</a>`
                      : `<span>Photo #${pIdx + 1}</span>`
                  }
                </div>`;
              })
              .join('')}</div>`
          : '<span class="no-photo">No Photo</span>';

      return `<tr>
        <td class="col-num">${idx + 1}</td>
        <td>
          <div class="wo">${escapeHtml(entry.workOrderNumber || '-')}</div>
          <div class="sub">Asset: <strong>${escapeHtml(entry.assetId || '-')}</strong></div>
          <div class="sub">Date: ${escapeHtml(entry.date || '-')}</div>
        </td>
        <td>
          <div><strong>Platform:</strong> ${escapeHtml(entry.platform || '-')}</div>
          <div><strong>Division:</strong> ${escapeHtml(entry.division || '-')}</div>
        </td>
        <td>
          <div><strong>To:</strong> ${escapeHtml(entry.receivedTo || '-')}</div>
          <div><strong>By:</strong> ${escapeHtml(entry.receivedBy || '-')}</div>
          <div><strong>Phone:</strong> ${escapeHtml(entry.phone || '-')}</div>
        </td>
        <td class="col-notes">${escapeHtml(entry.notes || '-')}</td>
        <td class="col-photos">${photosHtml}</td>
      </tr>`;
    })
    .join('');

  const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>EntryPro Register - ${escapeHtml(filename)}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 12mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #1e3a5f;
      color: #ffffff;
      padding: 14px 18px;
      border-radius: 8px;
      margin-bottom: 14px;
    }
    .header h1 {
      margin: 0 0 4px 0;
      font-size: 18px;
      letter-spacing: 0.2px;
    }
    .header p {
      margin: 0;
      font-size: 12px;
      color: #dbeafe;
    }
    .print-actions {
      display: flex;
      gap: 8px;
    }
    .btn-print {
      background: #ffffff;
      color: #1e3a5f;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th {
      background: #eff6ff;
      color: #1e3a5f;
      font-weight: 700;
      text-align: left;
      padding: 9px 8px;
      border: 1px solid #cbd5e1;
    }
    td {
      padding: 8px;
      border: 1px solid #cbd5e1;
      vertical-align: top;
      line-height: 1.45;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    tr {
      page-break-inside: avoid;
    }
    .col-num {
      width: 34px;
      text-align: center;
      font-weight: 700;
    }
    .wo {
      font-size: 12.5px;
      font-weight: 700;
      color: #1e3a5f;
      margin-bottom: 2px;
    }
    .sub {
      font-size: 11px;
      color: #334155;
    }
    .col-notes {
      max-width: 170px;
      word-break: break-word;
    }
    .col-photos {
      width: 190px;
    }
    .photos-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .photo-card {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 3px;
      background: #ffffff;
      text-align: center;
    }
    .photo-card img {
      display: block;
      width: 82px;
      height: 62px;
      object-fit: cover;
      border-radius: 4px;
    }
    .photo-card span,
    .photo-card a {
      display: block;
      font-size: 9.5px;
      color: #475569;
      margin-top: 2px;
      text-decoration: none;
    }
    .no-photo {
      color: #94a3b8;
      font-size: 11px;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
      .header {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      th, tr:nth-child(even) td {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>EntryPro — Lifting Equipment Register</h1>
      <p>Generated: ${escapeHtml(generatedLabel)} &nbsp;|&nbsp; Total Records: ${entries.length}</p>
    </div>
    <div class="print-actions no-print">
      <button class="btn-print" onclick="window.print()">Save as PDF / Print</button>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="col-num">#</th>
        <th>Work Order &amp; Asset</th>
        <th>Location &amp; Division</th>
        <th>Handover Details</th>
        <th>Notes</th>
        <th>Attached Photos</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        window.print();
      }, 350);
    });
  </script>
</body>
</html>`;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(reportHtml);
    printWindow.document.close();
    return filename;
  }

  // Fallback if popup is blocked on mobile browser
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(reportHtml);
    doc.close();
    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => {
        document.body.removeChild(iframe);
      }, 2000);
    }, 400);
  }

  return filename;
}
