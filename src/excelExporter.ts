import * as XLSX from 'xlsx';

export interface ExcelColumn<T> {
  header: string;
  key: keyof T | string;
  width?: number;
}

export interface ExportToExcelOptions<T> {
  filename: string;
  sheetName?: string;
  data: T[];
  columns: ExcelColumn<T>[];
  statusKey?: keyof T | string;
}

/**
 * Helper function to determine cell style based on status value.
 */
function getStatusCellStyle(value: string) {
  const lower = value.toLowerCase().trim();

  // Green scheme: Clean, On Track, Pass, Approved, Success
  if (
    lower.includes('clean') ||
    lower.includes('on track') ||
    lower.includes('pass') ||
    lower.includes('approved') ||
    lower.includes('success') ||
    lower === '100%'
  ) {
    return {
      font: { bold: true, color: { rgb: '15803D' } }, // emerald-700
      fill: { fgColor: { rgb: 'DCFCE7' } } // emerald-100
    };
  }

  // Red scheme: Overdue, Issues, Rejected, Critical, Deleted, Alert
  if (
    lower.includes('overdue') ||
    lower.includes('issue') ||
    lower.includes('rejected') ||
    lower.includes('critical') ||
    lower.includes('deleted') ||
    lower.includes('alert')
  ) {
    return {
      font: { bold: true, color: { rgb: 'B91C1C' } }, // rose-700
      fill: { fgColor: { rgb: 'FEE2E2' } } // rose-100
    };
  }

  // Amber scheme: Due Soon, Review, Mismatch, Damaged, Discrepancy, Warning, Pending, Override
  if (
    lower.includes('due soon') ||
    lower.includes('review') ||
    lower.includes('mismatch') ||
    lower.includes('damaged') ||
    lower.includes('no po') ||
    lower.includes('duplicate') ||
    lower.includes('override') ||
    lower.includes('warning') ||
    lower.includes('pending') ||
    lower.includes('unreadable') ||
    lower.includes('discrepancy')
  ) {
    return {
      font: { bold: true, color: { rgb: 'B45309' } }, // amber-700
      fill: { fgColor: { rgb: 'FEF3C7' } } // amber-100
    };
  }

  // Default neutral
  return {
    font: { bold: false, color: { rgb: '1E293B' } },
    fill: { fgColor: { rgb: 'F8FAFC' } }
  };
}

/**
 * Generates and downloads an Excel (.xlsx) file in the browser with:
 * 1. Bold header row with styled background
 * 2. Appropriate column widths so no text is truncated
 * 3. Color-coded status column cells matching the app theme
 */
export function exportToExcel<T extends Record<string, any>>({
  filename,
  sheetName = 'Sheet1',
  data,
  columns,
  statusKey
}: ExportToExcelOptions<T>): void {
  // Extract headers and data rows
  const headers = columns.map(col => col.header);
  const rows = data.map(item =>
    columns.map(col => {
      const val = item[col.key as string];
      if (val === null || val === undefined) return '';
      if (typeof val === 'boolean') return val ? 'Yes' : 'No';
      if (typeof val === 'object') return JSON.stringify(val);
      return val;
    })
  );

  const aoa = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // 1. Calculate appropriate column widths so no text is truncated
  const colWidths = columns.map((col, colIdx) => {
    let maxLen = col.header ? String(col.header).length : 10;

    data.forEach(item => {
      const rawVal = item[col.key as string];
      let strVal = '';
      if (rawVal !== null && rawVal !== undefined) {
        if (typeof rawVal === 'boolean') strVal = rawVal ? 'Yes' : 'No';
        else if (typeof rawVal === 'object') strVal = JSON.stringify(rawVal);
        else strVal = String(rawVal);
      }
      if (strVal.length > maxLen) {
        maxLen = strVal.length;
      }
    });

    // Add padding chs and enforce min/max bounds
    const width = Math.min(Math.max(maxLen + 4, col.width || 12), 70);
    return { wch: width };
  });

  ws['!cols'] = colWidths;

  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');

  // 2. Bold header row with light slate styling
  for (let C = range.s.c; C <= range.e.c; ++C) {
    const address = XLSX.utils.encode_cell({ r: 0, c: C });
    if (ws[address]) {
      ws[address].s = {
        font: { bold: true, color: { rgb: '0F172A' }, sz: 11, name: 'Calibri' },
        fill: { fgColor: { rgb: 'E2E8F0' } }, // Slate-200
        alignment: { vertical: 'center', horizontal: 'left', wrapText: true }
      };
    }
  }

  // Find status column index if specified
  const statusColIdx = statusKey
    ? columns.findIndex(col => String(col.key) === String(statusKey))
    : -1;

  // 3. Format data rows and apply color-coding on status cells
  for (let R = 1; R <= range.e.r; ++R) {
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_cell({ r: R, c: C });
      if (!ws[address]) continue;

      if (C === statusColIdx) {
        const rawVal = String(ws[address].v || '');
        const style = getStatusCellStyle(rawVal);
        ws[address].s = {
          ...style,
          alignment: { vertical: 'center', horizontal: 'center' }
        };
      } else {
        ws[address].s = {
          font: { color: { rgb: '1E293B' }, sz: 10, name: 'Calibri' },
          alignment: { vertical: 'center', horizontal: 'left' }
        };
      }
    }
  }

  // Create workbook and trigger download
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Ensure exact .xlsx extension in filename
  let finalFilename = filename;
  if (!finalFilename.toLowerCase().endsWith('.xlsx')) {
    finalFilename += '.xlsx';
  }

  XLSX.writeFile(wb, finalFilename, { cellStyles: true });
}
