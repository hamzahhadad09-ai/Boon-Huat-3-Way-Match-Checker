import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { PurchaseOrder, GoodsReceivedNote } from './types';

/**
 * Clean and sanitize a raw CSV string:
 * 1. Strip UTF-8 BOM (\uFEFF or \uFFFE) if present at start.
 * 2. Normalize CRLF (\r\n) and standalone CR (\r) line endings to LF (\n).
 */
export function sanitizeCsvText(csvText: string): string {
  if (!csvText) return '';
  // 1. Strip UTF-8 BOM
  let clean = csvText.replace(/^[\uFEFF\uFFFE]/, '');
  // 2. Normalize line endings
  clean = clean.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return clean;
}

/**
 * Sanitize cell values or header keys:
 * Remove invisible characters, stray \r, \n, \t, and trim whitespace.
 */
export function sanitizeCell(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/^[\uFEFF\uFFFE]/, '')
    .replace(/[\r\n\t]/g, '')
    .trim();
}

/**
 * Helper to safely extract a field value from a row object using normalized column names.
 * This ensures matching works even if column headers have slight formatting or casing variations.
 */
export function getFieldValue(row: Record<string, any>, candidates: string[]): string {
  if (!row) return '';
  const rowKeys = Object.keys(row);
  for (const candidate of candidates) {
    const targetNorm = candidate.toLowerCase().replace(/[^a-z0-9]/g, '');
    const matchedKey = rowKeys.find(
      k => sanitizeCell(k).toLowerCase().replace(/[^a-z0-9]/g, '') === targetNorm
    );
    if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== null) {
      return sanitizeCell(row[matchedKey]);
    }
  }
  return '';
}

export interface ParsedNumberResult {
  value: number | null;
  isUnreadable: boolean;
  rawValue: string;
}

/**
 * Parse a numeric field string strictly.
 * Returns value = null and isUnreadable = true if missing or unparseable.
 * Does NOT fallback silently to 0. A real 0 is returned as value = 0, isUnreadable = false.
 */
export function parseNumericField(rawVal: string, fieldName: string): ParsedNumberResult {
  const cleanStr = sanitizeCell(rawVal).replace(/[\$,]/g, '');
  
  if (cleanStr === '') {
    return {
      value: null,
      isUnreadable: true,
      rawValue: rawVal,
    };
  }

  const num = Number(cleanStr);
  if (isNaN(num) || !isFinite(num)) {
    return {
      value: null,
      isUnreadable: true,
      rawValue: rawVal,
    };
  }

  return {
    value: num,
    isUnreadable: false,
    rawValue: rawVal,
  };
}

/**
 * Parse Purchase Order CSV string or file content into PurchaseOrder records.
 */
export function parsePoCsvContent(csvContent: string): PurchaseOrder[] {
  const sanitized = sanitizeCsvText(csvContent);
  if (!sanitized.trim()) return [];

  const parsed = Papa.parse<Record<string, any>>(sanitized, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false, // Handle typing manually for strict parsing
    transformHeader: (h) => sanitizeCell(h),
  });

  return parsed.data.map((row) => {
    const poNumber = getFieldValue(row, ['PO Number', 'poNumber', 'po_number', 'PO #']);
    const poDate = getFieldValue(row, ['PO Date', 'poDate', 'po_date', 'Date']);
    const supplierName = getFieldValue(row, ['Supplier Name', 'supplierName', 'supplier_name', 'Supplier']);
    const itemDescription = getFieldValue(row, ['Item Description', 'itemDescription', 'item_description', 'Description', 'Item']);
    const expectedDelivery = getFieldValue(row, ['Expected Delivery', 'expectedDelivery', 'expected_delivery', 'Delivery Date']);

    const qtyOrderedRaw = getFieldValue(row, ['Qty Ordered', 'qtyOrdered', 'qty_ordered', 'Quantity Ordered', 'Qty']);
    const unitPriceRaw = getFieldValue(row, ['Unit Price ($)', 'Unit Price', 'unitPrice', 'unit_price', 'Price']);
    const totalAmountRaw = getFieldValue(row, ['Total Amount ($)', 'Total Amount', 'totalAmount', 'total_amount', 'Total']);

    const qtyParsed = parseNumericField(qtyOrderedRaw, 'Qty Ordered');
    const unitPriceParsed = parseNumericField(unitPriceRaw, 'Unit Price');
    let totalAmountParsed = parseNumericField(totalAmountRaw, 'Total Amount');

    // Calculate total amount if missing or unreadable but qty and unit price are available
    let totalAmountValue = totalAmountParsed.value;
    if ((totalAmountValue === null || totalAmountParsed.isUnreadable) && qtyParsed.value !== null && unitPriceParsed.value !== null) {
      totalAmountValue = parseFloat((qtyParsed.value * unitPriceParsed.value).toFixed(2));
    }

    const isUnreadable = qtyParsed.isUnreadable || unitPriceParsed.isUnreadable;
    const parseErrors: string[] = [];
    if (qtyParsed.isUnreadable) parseErrors.push(`Unreadable Qty Ordered ("${qtyOrderedRaw}")`);
    if (unitPriceParsed.isUnreadable) parseErrors.push(`Unreadable Unit Price ("${unitPriceRaw}")`);

    return {
      poNumber,
      poDate,
      supplierName,
      itemDescription,
      qtyOrdered: qtyParsed.value,
      unitPrice: unitPriceParsed.value ?? 0,
      totalAmount: totalAmountValue ?? 0,
      expectedDelivery,
      isUnreadable,
      parseError: parseErrors.length > 0 ? parseErrors.join('; ') : undefined,
      rawQtyOrdered: qtyOrderedRaw,
    };
  });
}

/**
 * Parse Goods Received Note CSV string or file content into GoodsReceivedNote records.
 */
export function parseGrnCsvContent(csvContent: string): GoodsReceivedNote[] {
  const sanitized = sanitizeCsvText(csvContent);
  if (!sanitized.trim()) return [];

  const parsed = Papa.parse<Record<string, any>>(sanitized, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (h) => sanitizeCell(h),
  });

  return parsed.data.map((row) => {
    const grnNumber = getFieldValue(row, ['GRN Number', 'grnNumber', 'grn_number', 'GRN #']);
    const grnDate = getFieldValue(row, ['GRN Date', 'grnDate', 'grn_date', 'Date']);
    const poNumber = getFieldValue(row, ['PO Number', 'poNumber', 'po_number', 'PO #']);
    const supplierName = getFieldValue(row, ['Supplier Name', 'supplierName', 'supplier_name', 'Supplier']);
    const itemDescription = getFieldValue(row, ['Item Description', 'itemDescription', 'item_description', 'Description', 'Item']);
    const condition = getFieldValue(row, ['Condition', 'condition', 'Notes', 'Item Condition']) || 'Good';
    const receivedBy = getFieldValue(row, ['Received By', 'receivedBy', 'received_by', 'ReceivedBy']);

    const qtyOrderedRaw = getFieldValue(row, ['Qty Ordered', 'qtyOrdered', 'qty_ordered', 'Quantity Ordered']);
    const qtyReceivedRaw = getFieldValue(row, ['Qty Received', 'qtyReceived', 'qty_received', 'Quantity Received', 'Received Qty']);

    const qtyOrderedParsed = parseNumericField(qtyOrderedRaw, 'Qty Ordered');
    const qtyReceivedParsed = parseNumericField(qtyReceivedRaw, 'Qty Received');

    const isUnreadable = qtyReceivedParsed.isUnreadable;
    const parseErrors: string[] = [];
    if (qtyReceivedParsed.isUnreadable) {
      parseErrors.push(`Unreadable or missing Qty Received ("${qtyReceivedRaw}")`);
    }

    return {
      grnNumber,
      grnDate,
      poNumber,
      supplierName,
      itemDescription,
      qtyOrdered: qtyOrderedParsed.value,
      qtyReceived: qtyReceivedParsed.value,
      condition,
      receivedBy,
      isUnreadable,
      parseError: parseErrors.length > 0 ? parseErrors.join('; ') : undefined,
      rawQtyReceived: qtyReceivedRaw,
    };
  });
}

// Expected column candidate lists for validation
export const PO_REQUIRED_CANDIDATE_GROUPS = [
  { name: 'PO Number', candidates: ['PO Number', 'poNumber', 'po_number', 'PO #'] },
  { name: 'Supplier Name', candidates: ['Supplier Name', 'supplierName', 'supplier_name', 'Supplier'] },
  { name: 'Item Description', candidates: ['Item Description', 'itemDescription', 'item_description', 'Description', 'Item'] },
  { name: 'Qty Ordered', candidates: ['Qty Ordered', 'qtyOrdered', 'qty_ordered', 'Quantity Ordered', 'Qty'] },
  { name: 'Unit Price', candidates: ['Unit Price ($)', 'Unit Price', 'unitPrice', 'unit_price', 'Price'] }
];

export const GRN_REQUIRED_CANDIDATE_GROUPS = [
  { name: 'GRN Number', candidates: ['GRN Number', 'grnNumber', 'grn_number', 'GRN #'] },
  { name: 'PO Number', candidates: ['PO Number', 'poNumber', 'po_number', 'PO #'] },
  { name: 'Supplier Name', candidates: ['Supplier Name', 'supplierName', 'supplier_name', 'Supplier'] },
  { name: 'Item Description', candidates: ['Item Description', 'itemDescription', 'item_description', 'Description', 'Item'] },
  { name: 'Qty Received', candidates: ['Qty Received', 'qtyReceived', 'qty_received', 'Quantity Received', 'Received Qty'] }
];

/**
 * Validates whether the given headers contain the required column candidates.
 */
export function validateHeaders(headers: string[], requiredGroups: { name: string; candidates: string[] }[]): { isValid: boolean; missing: string[] } {
  const normalizedHeaders = headers.map(h => sanitizeCell(h).toLowerCase().replace(/[^a-z0-9]/g, ''));
  const missing: string[] = [];

  for (const group of requiredGroups) {
    const found = group.candidates.some(cand => {
      const normCand = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
      return normalizedHeaders.includes(normCand);
    });
    if (!found) {
      missing.push(group.name);
    }
  }

  return {
    isValid: missing.length === 0,
    missing,
  };
}

/**
 * Convert an uploaded file (CSV or Excel .xlsx/.xls) to a CSV string.
 * If it's an Excel file, reads the first sheet and converts it into standard CSV text.
 */
export async function fileToCsvText(file: File): Promise<{ csvContent: string; isExcel: boolean }> {
  const fileName = file.name.toLowerCase();
  const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

  if (isExcel) {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('The uploaded Excel workbook contains no sheets.');
    }
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const csvContent = XLSX.utils.sheet_to_csv(worksheet);
    return { csvContent, isExcel: true };
  } else {
    let text = '';
    if (file.text) {
      text = await file.text();
    } else {
      text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsText(file);
      });
    }
    return { csvContent: text, isExcel: false };
  }
}

/**
 * Parses a Purchase Order file (.csv, .xlsx, or .xls).
 * Converts Excel first sheet to CSV if needed, validates required PO columns,
 * and feeds data into parsePoCsvContent.
 */
export async function parsePoFile(file: File): Promise<PurchaseOrder[]> {
  const { csvContent, isExcel } = await fileToCsvText(file);
  const sanitized = sanitizeCsvText(csvContent);
  if (!sanitized.trim()) {
    throw new Error(`The uploaded ${isExcel ? 'Excel' : 'CSV'} file is empty.`);
  }

  // Parse header line to validate columns
  const firstParse = Papa.parse<Record<string, any>>(sanitized, {
    header: true,
    skipEmptyLines: 'greedy',
    preview: 1,
    transformHeader: (h) => sanitizeCell(h),
  });

  const headers = firstParse.meta.fields || [];
  const validation = validateHeaders(headers, PO_REQUIRED_CANDIDATE_GROUPS);

  if (!validation.isValid) {
    const fileType = isExcel ? 'Excel' : 'CSV';
    throw new Error(
      `Uploaded ${fileType} file is missing expected Purchase Order columns (${validation.missing.join(', ')}). ` +
      `Expected headers: PO Number, PO Date, Supplier Name, Item Description, Qty Ordered, Unit Price, Total Amount, Expected Delivery.`
    );
  }

  return parsePoCsvContent(sanitized);
}

/**
 * Parses a Goods Received Note file (.csv, .xlsx, or .xls).
 * Converts Excel first sheet to CSV if needed, validates required GRN columns,
 * and feeds data into parseGrnCsvContent.
 */
export async function parseGrnFile(file: File): Promise<GoodsReceivedNote[]> {
  const { csvContent, isExcel } = await fileToCsvText(file);
  const sanitized = sanitizeCsvText(csvContent);
  if (!sanitized.trim()) {
    throw new Error(`The uploaded ${isExcel ? 'Excel' : 'CSV'} file is empty.`);
  }

  // Parse header line to validate columns
  const firstParse = Papa.parse<Record<string, any>>(sanitized, {
    header: true,
    skipEmptyLines: 'greedy',
    preview: 1,
    transformHeader: (h) => sanitizeCell(h),
  });

  const headers = firstParse.meta.fields || [];
  const validation = validateHeaders(headers, GRN_REQUIRED_CANDIDATE_GROUPS);

  if (!validation.isValid) {
    const fileType = isExcel ? 'Excel' : 'CSV';
    throw new Error(
      `Uploaded ${fileType} file is missing expected Goods Received Note columns (${validation.missing.join(', ')}). ` +
      `Expected headers: GRN Number, GRN Date, PO Number, Supplier Name, Item Description, Qty Ordered, Qty Received, Condition, Received By.`
    );
  }

  return parseGrnCsvContent(sanitized);
}
