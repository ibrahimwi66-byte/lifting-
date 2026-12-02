import { EquipmentEntry } from '../types/register';

type EntryWithOptionalLinks = EquipmentEntry & {
  photoUrl?: string;
  photoUrls?: string[];
  imageUrl?: string;
  images?: string[];
};

interface ExtractedPdfImage {
  data: Uint8Array;
  width: number;
  height: number;
  filter: '/DCTDecode' | '/FlateDecode';
  colorSpace: '/DeviceRGB';
  bitsPerComponent: number;
}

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

function getEntryPhotoLinksText(item: EquipmentEntry): string {
  const sources = getEntryPhotoSources(item);
  if (sources.length === 0) return '';
  return sources
    .map((src, idx) => {
      if (src.startsWith('data:image/')) {
        return `Photo ${idx + 1}: [Embedded Image]`;
      }
      return src;
    })
    .join(' | ');
}

export function buildManifestSummaryText(entries: EquipmentEntry[]): string {
  return entries
    .map((e, idx) => {
      const links = getEntryPhotoLinksText(e);
      const photoPart = links ? ` | Photos: ${links}` : '';
      return `${idx + 1}. WO: ${e.workOrderNumber} | Asset: ${e.assetId} | Platform: ${e.platform} | Division: ${e.division} | To: ${e.receivedTo} | By: ${e.receivedBy}${photoPart}`;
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
    'Photo Links',
  ];

  const dataRows = entries.map((item, idx) => {
    const sources = getEntryPhotoSources(item);
    const linksText = getEntryPhotoLinksText(item);
    return [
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
      sources.length,
      linksText || 'No Photo',
    ];
  });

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

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getJpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  let i = 2;
  while (i + 8 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      i += 2;
      continue;
    }
    if (i + 3 >= bytes.length) break;
    const segmentLength = (bytes[i + 2] << 8) | bytes[i + 3];
    if (
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3
    ) {
      if (i + 8 < bytes.length) {
        const height = (bytes[i + 5] << 8) | bytes[i + 6];
        const width = (bytes[i + 7] << 8) | bytes[i + 8];
        if (width > 0 && height > 0) {
          return { width, height };
        }
      }
      break;
    }
    if (segmentLength < 2) break;
    i += 2 + segmentLength;
  }
  return null;
}

function parseDataUrlImage(dataUrl: string): ExtractedPdfImage | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const base64Body = match[2];
  if (!base64Body) return null;

  try {
    const bytes = base64ToUint8Array(base64Body);
    if (mime.includes('jpeg') || mime.includes('jpg')) {
      const dims = getJpegDimensions(bytes);
      if (!dims) return null;
      return {
        data: bytes,
        width: dims.width,
        height: dims.height,
        filter: '/DCTDecode',
        colorSpace: '/DeviceRGB',
        bitsPerComponent: 8,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function latin1BytesToBinaryString(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    out += String.fromCharCode.apply(null, Array.from(slice));
  }
  return out;
}

function fitWithinBox(
  naturalW: number,
  naturalH: number,
  maxW: number,
  maxH: number
): { drawW: number; drawH: number } {
  const safeW = Math.max(1, naturalW);
  const safeH = Math.max(1, naturalH);
  const ratio = Math.min(maxW / safeW, maxH / safeH, 1);
  return {
    drawW: Math.max(24, Number((safeW * ratio).toFixed(2))),
    drawH: Math.max(24, Number((safeH * ratio).toFixed(2))),
  };
}

export function exportEntriesToPdf(entries: EquipmentEntry[]): string {
  const filename = `${formatTodayStamp()}.pdf`;

  const pageWidth = 612;
  const pageHeight = 842;
  const marginLeft = 40;
  const topY = 795;
  const bottomLimit = 60;
  const lineHeight = 14;
  const maxImgW = 140;
  const maxImgH = 95;

  interface PageStream {
    ops: string[];
    xObjects: Array<{ name: string; objNum: number }>;
  }

  const pages: PageStream[] = [{ ops: [], xObjects: [] }];
  let currentPageIdx = 0;
  let cursorY = topY;
  let imageCounter = 0;
  const imageObjects: Array<{
    objNum: number;
    img: ExtractedPdfImage;
  }> = [];

  // Reserve object numbers:
  // 1 = Catalog, 2 = Pages, 3 = Font F1
  let nextObjNum = 4;
  const fontObjNum = 3;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < bottomLimit) {
      pages.push({ ops: [], xObjects: [] });
      currentPageIdx = pages.length - 1;
      cursorY = topY;
    }
  };

  const addTextLine = (text: string, fontSize = 10) => {
    ensureSpace(lineHeight);
    const page = pages[currentPageIdx];
    const safe = escapePdfText(text);
    page.ops.push(
      `BT /F1 ${fontSize} Tf ${marginLeft} ${cursorY.toFixed(2)} Td (${safe}) Tj ET`
    );
    cursorY -= lineHeight;
  };

  addTextLine('EntryPro - Lifting Equipment Register', 13);
  addTextLine(
    `Generated: ${new Date().toISOString()} | Records: ${entries.length}`,
    9
  );
  addTextLine('------------------------------------------------------------', 9);
  cursorY -= 4;

  entries.forEach((entry, idx) => {
    const sources = getEntryPhotoSources(entry);
    const urlSources = sources.filter(
      (s) => s.startsWith('http://') || s.startsWith('https://')
    );
    const embeddedImages = sources
      .filter((s) => s.startsWith('data:image/'))
      .map(parseDataUrlImage)
      .filter((img): img is ExtractedPdfImage => img !== null);

    ensureSpace(lineHeight * 4);
    addTextLine(
      `${idx + 1}. WO: ${entry.workOrderNumber || '-'} | Asset: ${entry.assetId || '-'} | Date: ${entry.date || '-'}`
    );
    addTextLine(
      `   Platform: ${entry.platform || '-'} | Division: ${entry.division || '-'}`
    );
    addTextLine(
      `   To: ${entry.receivedTo || '-'} | By: ${entry.receivedBy || '-'} | Phone: ${entry.phone || '-'}`
    );
    if (entry.notes) {
      addTextLine(`   Notes: ${entry.notes}`);
    }

    if (urlSources.length > 0) {
      urlSources.forEach((url, uIdx) => {
        addTextLine(`   Photo Link ${uIdx + 1}: ${url}`, 9);
      });
    } else if (sources.length > 0 && embeddedImages.length === 0) {
      addTextLine(`   Photos: ${sources.length} attached`, 9);
    }

    embeddedImages.forEach((img, imgIdx) => {
      const { drawW, drawH } = fitWithinBox(
        img.width,
        img.height,
        maxImgW,
        maxImgH
      );
      ensureSpace(drawH + 14);

      imageCounter += 1;
      const xObjName = `/Im${imageCounter}`;
      const imgObjNum = nextObjNum++;
      imageObjects.push({ objNum: imgObjNum, img });

      const page = pages[currentPageIdx];
      page.xObjects.push({ name: xObjName, objNum: imgObjNum });

      const imgBottomY = cursorY - drawH;
      page.ops.push(
        `q ${drawW} 0 0 ${drawH} ${marginLeft} ${imgBottomY.toFixed(2)} cm ${xObjName} Do Q`
      );
      cursorY = imgBottomY - 10;

      if (imgIdx === embeddedImages.length - 1) {
        cursorY -= 4;
      }
    });

    cursorY -= 6;
  });

  // Build PDF objects
  const pageObjNums: number[] = [];
  const contentObjNums: number[] = [];

  for (let i = 0; i < pages.length; i++) {
    pageObjNums.push(nextObjNum++);
    contentObjNums.push(nextObjNum++);
  }

  const catalogObjNum = 1;
  const pagesObjNum = 2;

  const objMap = new Map<number, string>();
  objMap.set(
    catalogObjNum,
    `${catalogObjNum} 0 obj\n<< /Type /Catalog /Pages ${pagesObjNum} 0 R >>\nendobj\n`
  );
  objMap.set(
    pagesObjNum,
    `${pagesObjNum} 0 obj\n<< /Type /Pages /Kids [${pageObjNums
      .map((n) => `${n} 0 R`)
      .join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`
  );
  objMap.set(
    fontObjNum,
    `${fontObjNum} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`
  );

  for (const item of imageObjects) {
    const binStr = latin1BytesToBinaryString(item.img.data);
    objMap.set(
      item.objNum,
      `${item.objNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${item.img.width} /Height ${item.img.height} /ColorSpace ${item.img.colorSpace} /BitsPerComponent ${item.img.bitsPerComponent} /Filter ${item.img.filter} /Length ${binStr.length} >>\nstream\n${binStr}\nendstream\nendobj\n`
    );
  }

  pages.forEach((page, idx) => {
    const pageObjNum = pageObjNums[idx];
    const contentObjNum = contentObjNums[idx];
    const streamStr = page.ops.join('\n');

    const xObjEntries = page.xObjects
      .map((x) => `${x.name} ${x.objNum} 0 R`)
      .join(' ');
    const xObjDict = xObjEntries ? ` /XObject << ${xObjEntries} >>` : '';

    objMap.set(
      pageObjNum,
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent ${pagesObjNum} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${contentObjNum} 0 R /Resources << /Font << /F1 ${fontObjNum} 0 R >>${xObjDict} >> >>\nendobj\n`
    );
    objMap.set(
      contentObjNum,
      `${contentObjNum} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`
    );
  });

  const totalObjs = nextObjNum - 1;
  let pdfBinary = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (let objId = 1; objId <= totalObjs; objId++) {
    offsets.push(pdfBinary.length);
    pdfBinary += objMap.get(objId) ?? '';
  }

  const xrefStart = pdfBinary.length;
  pdfBinary += `xref\n0 ${totalObjs + 1}\n`;
  pdfBinary += '0000000000 65535 f \n';
  for (let objId = 1; objId <= totalObjs; objId++) {
    pdfBinary += `${String(offsets[objId]).padStart(10, '0')} 00000 n \n`;
  }
  pdfBinary += `trailer\n<< /Size ${totalObjs + 1} /Root ${catalogObjNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const outBytes = new Uint8Array(pdfBinary.length);
  for (let i = 0; i < pdfBinary.length; i++) {
    outBytes[i] = pdfBinary.charCodeAt(i) & 0xff;
  }

  const blob = new Blob([outBytes], { type: 'application/pdf' });
  triggerBlobDownload(blob, filename);
  return filename;
}
