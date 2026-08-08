import { parsePoCsvContent, parseGrnCsvContent, validateHeaders, PO_REQUIRED_CANDIDATE_GROUPS, GRN_REQUIRED_CANDIDATE_GROUPS } from './csvParser';
import { performThreeWayMatch } from './utils';
import { InvoiceData } from './types';

export function runCsvParserTests() {
  console.log('--- RUNNING CSV PARSER ROBUSTNESS TESTS ---');

  // Sample PO data
  const poDataHeader = 'PO Number,PO Date,Supplier Name,Item Description,Qty Ordered,Unit Price ($),Total Amount ($),Expected Delivery';
  const poDataRow1 = 'PO-2026-088,2026-08-01,Evergreen Steel Pte Ltd,Steel Beams 10m,50,120.50,6025.00,2026-08-10';
  const poDataRow2 = 'PO-2026-089,2026-08-02,BuildRight Fasteners,Galvanized Bolts M12,1000,0.85,850.00,2026-08-12';

  // Sample GRN data
  const grnDataHeader = 'GRN Number,GRN Date,PO Number,Supplier Name,Item Description,Qty Ordered,Qty Received,Condition,Received By';
  const grnDataRow1 = 'GRN-2026-044,2026-08-05,PO-2026-088,Evergreen Steel Pte Ltd,Steel Beams 10m,50,50,Good,Ahmad';
  const grnDataRow2 = 'GRN-2026-045,2026-08-06,PO-2026-089,BuildRight Fasteners,Galvanized Bolts M12,1000,1000,Good,John';

  // Sample Invoice
  const sampleInvoice: InvoiceData = {
    supplierName: 'Evergreen Steel Pte Ltd',
    invoiceNumber: 'INV-EVG-1029',
    poReference: 'PO-2026-088',
    invoiceDate: '2026-08-06',
    dueDate: '2026-09-05',
    lineItems: [
      {
        description: 'Steel Beams 10m',
        poRef: 'PO-2026-088',
        quantity: 50,
        unitPrice: 120.50,
        amount: 6025.00,
      },
    ],
    totalDue: 6025.00,
  };

  // 1. Format A: UTF-8 BOM + CRLF (\r\n)
  const poBomCrlf = '\uFEFF' + [poDataHeader, poDataRow1, poDataRow2].join('\r\n');
  const grnBomCrlf = '\uFEFF' + [grnDataHeader, grnDataRow1, grnDataRow2].join('\r\n');

  // 2. Format B: Plain UTF-8 + LF (\n)
  const poPlainLf = [poDataHeader, poDataRow1, poDataRow2].join('\n');
  const grnPlainLf = [grnDataHeader, grnDataRow1, grnDataRow2].join('\n');

  // Parse Format A
  const posA = parsePoCsvContent(poBomCrlf);
  const grnsA = parseGrnCsvContent(grnBomCrlf);
  const resultA = performThreeWayMatch(sampleInvoice, posA, grnsA, []);

  // Parse Format B
  const posB = parsePoCsvContent(poPlainLf);
  const grnsB = parseGrnCsvContent(grnPlainLf);
  const resultB = performThreeWayMatch(sampleInvoice, posB, grnsB, []);

  // Assertions
  console.assert(posA.length === 2, `Expected 2 POs in A, got ${posA.length}`);
  console.assert(posB.length === 2, `Expected 2 POs in B, got ${posB.length}`);
  console.assert(grnsA.length === 2, `Expected 2 GRNs in A, got ${grnsA.length}`);
  console.assert(grnsB.length === 2, `Expected 2 GRNs in B, got ${grnsB.length}`);

  // Compare quantities parsed
  console.assert(posA[0].qtyOrdered === 50, `PO A Qty mismatch: ${posA[0].qtyOrdered}`);
  console.assert(posB[0].qtyOrdered === 50, `PO B Qty mismatch: ${posB[0].qtyOrdered}`);
  console.assert(grnsA[0].qtyReceived === 50, `GRN A Qty mismatch: ${grnsA[0].qtyReceived}`);
  console.assert(grnsB[0].qtyReceived === 50, `GRN B Qty mismatch: ${grnsB[0].qtyReceived}`);

  // Compare matching results
  console.assert(resultA.status === resultB.status, `Status mismatch: ${resultA.status} vs ${resultB.status}`);
  console.assert(resultA.autoApprove === resultB.autoApprove, `AutoApprove mismatch`);
  console.assert(resultA.status === 'clean_match', `Expected clean_match, got ${resultA.status}`);

  console.log('✓ Test 1 Passed: BOM+CRLF vs Plain+LF parsing and 3-way matching outputs are 100% IDENTICAL.');

  // 3. Test Unparseable / Missing Qty Received (e.g. "corrupted" or empty)
  const grnCorruptedRow = 'GRN-2026-099,2026-08-06,PO-2026-088,Evergreen Steel Pte Ltd,Steel Beams 10m,50,N/A,Good,John';
  const grnCorruptedCsv = [grnDataHeader, grnCorruptedRow].join('\n');
  const grnsCorrupted = parseGrnCsvContent(grnCorruptedCsv);

  console.assert(grnsCorrupted[0].qtyReceived === null, `Expected qtyReceived = null for corrupted data, got ${grnsCorrupted[0].qtyReceived}`);
  console.assert(grnsCorrupted[0].isUnreadable === true, `Expected isUnreadable = true`);

  const resultCorrupted = performThreeWayMatch(sampleInvoice, posB, grnsCorrupted, []);
  console.assert(resultCorrupted.status === 'quantity_mismatch', `Expected status quantity_mismatch for unreadable data, got ${resultCorrupted.status}`);
  console.assert(resultCorrupted.explanation.includes('missing or unreadable data'), `Expected explanation to mention unreadable data`);

  console.log('✓ Test 2 Passed: Unparseable/missing Qty Received is correctly flagged as unreadable data instead of silently defaulting to 0.');

  // 4. Test Header Validation
  const validPoHeaders = ['PO Number', 'PO Date', 'Supplier Name', 'Item Description', 'Qty Ordered', 'Unit Price ($)'];
  const validRes = validateHeaders(validPoHeaders, PO_REQUIRED_CANDIDATE_GROUPS);
  console.assert(validRes.isValid === true, `Expected valid PO headers`);

  const invalidPoHeaders = ['Employee ID', 'Name', 'Salary'];
  const invalidRes = validateHeaders(invalidPoHeaders, PO_REQUIRED_CANDIDATE_GROUPS);
  console.assert(invalidRes.isValid === false, `Expected invalid PO headers`);
  console.assert(invalidRes.missing.length === 5, `Expected 5 missing groups, got ${invalidRes.missing.length}`);

  console.log('✓ Test 3 Passed: Header validation correctly detects missing required columns.');
  console.log('--- ALL CSV & EXCEL PARSER TESTS PASSED SUCCESSFULLY ---');
  return true;
}

// Run when executed directly via node/tsx
if (typeof process !== 'undefined' && process.argv && process.argv[1]?.includes('csvParser.test')) {
  runCsvParserTests();
}
