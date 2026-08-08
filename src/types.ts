export interface PurchaseOrder {
  poNumber: string;
  poDate: string;
  supplierName: string;
  itemDescription: string;
  qtyOrdered: number | null;
  unitPrice: number;
  totalAmount: number;
  expectedDelivery: string;
  isUnreadable?: boolean;
  parseError?: string;
  rawQtyOrdered?: string;
}

export interface GoodsReceivedNote {
  grnNumber: string;
  grnDate: string;
  poNumber: string;
  supplierName: string;
  itemDescription: string;
  qtyOrdered: number | null;
  qtyReceived: number | null;
  condition: string;
  receivedBy: string;
  isUnreadable?: boolean;
  parseError?: string;
  rawQtyReceived?: string;
}

export interface InvoiceLineItem {
  description: string;
  poRef: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface InvoiceData {
  supplierName: string;
  invoiceNumber: string;
  poReference: string;
  invoiceDate: string;
  dueDate: string;
  lineItems: InvoiceLineItem[];
  totalDue: number;
  confidenceScore?: number;
  flags?: string[];
  originalValues?: Record<string, any>;
  editedFieldsNote?: Record<string, string>;
}

export type MatchStatus =
  | 'clean_match'
  | 'quantity_mismatch'
  | 'price_mismatch'
  | 'condition_issue'
  | 'possible_duplicate'
  | 'no_po_found'
  | 'invalid_json';

export interface MatchResult {
  status: MatchStatus;
  additionalFlags?: string[];
  explanation: string;
  recommendedAction: string;
  autoApprove: boolean;
  financialImpact?: number;
  humanOverride?: boolean;
  overrideDecision?: string;
  overrideReason?: string;
}

export interface HistoryItem {
  id: string;
  invoiceNumber: string;
  poReference: string;
  totalAmount: number;
  supplier: string;
  status: MatchStatus;
  timestamp: string;
  result: MatchResult;
  invoiceData: InvoiceData;
}

export type AuditActionType =
  | 'invoice_added'
  | 'invoice_edited'
  | 'invoice_deleted'
  | 'payment_completed'
  | 'invoice_reversed'
  | 'grn_scanned'
  | 'grn_corrected'
  | 'po_updated'
  | 'login'
  | 'logout'
  | 'human_override'
  | 'settings_updated';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actionType: AuditActionType;
  user: string;
  description: string;
  details?: Record<string, any>;
  addedBy?: string;
  lastModifiedBy?: string;
  lastModifiedAt?: string;
}

export interface UserProfile {
  username: string;
  name: string;
  role: string;
  avatarText?: string;
}

