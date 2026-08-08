import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { HistoryItem, InvoiceData, MatchResult, MatchStatus, PurchaseOrder, GoodsReceivedNote } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getStatusColorBadge(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400";
    case "possible_duplicate":
    case "invalid_json": return "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400";
    case "no_po_found": return "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
    default: return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
  }
}

export function getStatusHeaderClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "bg-emerald-50 border-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-900/50";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "bg-amber-50 border-amber-100 dark:bg-amber-950/50 dark:border-amber-900/50";
    case "possible_duplicate":
    case "invalid_json": return "bg-rose-50 border-rose-100 dark:bg-rose-950/50 dark:border-rose-900/50";
    case "no_po_found": return "bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700";
    default: return "bg-slate-50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-700";
  }
}

export function getStatusIconBgClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "bg-emerald-500 dark:bg-emerald-600";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "bg-amber-500 dark:bg-amber-600";
    case "possible_duplicate":
    case "invalid_json": return "bg-rose-500 dark:bg-rose-600";
    case "no_po_found": return "bg-slate-500 dark:bg-slate-600";
    default: return "bg-slate-400 dark:bg-slate-500";
  }
}

export function getStatusTitleClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "text-emerald-900 dark:text-emerald-300";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "text-amber-900 dark:text-amber-300";
    case "possible_duplicate":
    case "invalid_json": return "text-rose-900 dark:text-rose-300";
    case "no_po_found": return "text-slate-900 dark:text-slate-300";
    default: return "text-slate-800 dark:text-slate-300";
  }
}

export function getStatusSubtitleClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "text-emerald-800 dark:text-emerald-400/80";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "text-amber-800 dark:text-amber-400/80";
    case "possible_duplicate":
    case "invalid_json": return "text-rose-800 dark:text-rose-400/80";
    case "no_po_found": return "text-slate-700 dark:text-slate-400";
    default: return "text-slate-600 dark:text-slate-400";
  }
}

export function getStatusMetaClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "text-emerald-600 dark:text-emerald-500/80";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "text-amber-600 dark:text-amber-500/80";
    case "possible_duplicate":
    case "invalid_json": return "text-rose-600 dark:text-rose-500/80";
    case "no_po_found": return "text-slate-500 dark:text-slate-500";
    default: return "text-slate-400 dark:text-slate-500";
  }
}

export function getStatusMetaTitleClass(status: MatchStatus): string {
  switch (status) {
    case "clean_match": return "text-emerald-900 dark:text-emerald-300";
    case "quantity_mismatch":
    case "price_mismatch":
    case "condition_issue": return "text-amber-900 dark:text-amber-300";
    case "possible_duplicate":
    case "invalid_json": return "text-rose-900 dark:text-rose-300";
    case "no_po_found": return "text-slate-800 dark:text-slate-300";
    default: return "text-slate-700 dark:text-slate-300";
  }
}

export function getStatusLabel(status: MatchStatus): string {
  switch (status) {
    case "clean_match":
      return "Clean Match";
    case "quantity_mismatch":
      return "Quantity Mismatch";
    case "price_mismatch":
      return "Price Mismatch";
    case "condition_issue":
      return "Condition Issue";
    case "possible_duplicate":
      return "Possible Duplicate";
    case "no_po_found":
      return "No PO Found";
    case "invalid_json":
      return "Invalid Invoice Data";
    default:
      return "Unknown";
  }
}

export function performThreeWayMatch(
  invoice: InvoiceData,
  pos: PurchaseOrder[],
  grns: GoodsReceivedNote[],
  history: HistoryItem[]
): MatchResult {
  const additionalFlags: string[] = [];
  const explanations: string[] = [];
  
  // 1. Check for invalid data
  if (!invoice || !invoice.invoiceNumber) {
    return {
      status: "invalid_json",
      explanation: "The provided invoice data is missing required fields like invoiceNumber or poReference.",
      recommendedAction: "Check the JSON format and try again.",
      autoApprove: false,
    };
  }

  // 2. Check for possible duplicates in history
  let duplicateExplanation: string | null = null;
  if (invoice.poReference) {
    let duplicateOf: string | null = null;
    
    for (const h of history) {
      if (h.poReference === invoice.poReference) {
        let isDup = false;
        
        // Exact same invoice number
        if (h.invoiceNumber && invoice.invoiceNumber && h.invoiceNumber === invoice.invoiceNumber) {
           isDup = true;
        }

        // Amount identical or very close (within 1%)
        if (!isDup && h.totalAmount > 0 && invoice.totalDue > 0) {
            const diff = Math.abs(h.totalAmount - invoice.totalDue);
            if (diff / Math.max(h.totalAmount, invoice.totalDue) <= 0.01) {
                isDup = true;
            }
        }
        
        // Supplier name and line item descriptions are identical or very similar
        if (!isDup) {
             const supplierSimilar = h.supplier?.toLowerCase() === invoice.supplierName?.toLowerCase();
             const hDescs = h.invoiceData.lineItems?.map(l => l.description?.toLowerCase() || '').sort().join('|') || '';
             const currDescs = invoice.lineItems?.map(l => l.description?.toLowerCase() || '').sort().join('|') || '';
             
             if (supplierSimilar && hDescs && currDescs && hDescs === currDescs) {
                 isDup = true;
             }
        }

        if (isDup) {
            duplicateOf = h.invoiceNumber;
            break;
        }
      }
    }

    if (duplicateOf) {
      additionalFlags.push("possible_duplicate");
      duplicateExplanation = `this invoice has the same amount ($${invoice.totalDue}) as ${duplicateOf}, already processed for the same PO — please verify this isn't a duplicate`;
    }
  }

  // 3. Find PO and GRN
  const poRef = invoice.poReference;
  if (!poRef) {
    let finalExplanation = `The invoice from ${invoice.supplierName} does not contain a PO reference.`;
    if (duplicateExplanation) {
      finalExplanation += ` Additionally, ${duplicateExplanation}.`;
    }
    return {
      status: "no_po_found",
      additionalFlags,
      explanation: finalExplanation,
      recommendedAction: "Manually verify this invoice with the requester. New or occasional suppliers may not have a formal PO.",
      autoApprove: false,
    };
  }

  const matchingPOs = pos.filter((po) => po.poNumber === poRef);
  const matchingGRNs = grns.filter((grn) => grn.poNumber === poRef);

  if (matchingPOs.length === 0 || matchingGRNs.length === 0) {
    let finalExplanation = `We could not find PO ${poRef} or its associated Goods Received Note in the uploaded records.`;
    if (duplicateExplanation) {
      finalExplanation += ` Additionally, ${duplicateExplanation}.`;
    }
    return {
      status: "no_po_found",
      additionalFlags,
      explanation: finalExplanation,
      recommendedAction: "Manually verify the PO and GRN existence. Ensure the latest records are uploaded.",
      autoApprove: false,
    };
  }

  // We assume line items correspond to the PO items.
  // Let's aggregate Invoice, PO and GRN quantities and amounts for this specific PO.
  
  let totalPoAmount = 0;
  let totalPoQty = 0;
  let hasUnreadablePoData = false;
  const unreadablePoNotes: string[] = [];

  matchingPOs.forEach(po => {
    totalPoAmount += po.totalAmount;
    if (po.isUnreadable || po.qtyOrdered === null || isNaN(po.qtyOrdered)) {
      hasUnreadablePoData = true;
      unreadablePoNotes.push(`PO ${po.poNumber || poRef} quantity ordered could not be read (raw value: "${po.rawQtyOrdered ?? ''}")`);
    } else {
      totalPoQty += po.qtyOrdered;
    }
  });

  let totalGrnQty = 0;
  let hasUnreadableGrnData = false;
  const unreadableGrnNotes: string[] = [];
  let hasConditionIssue = false;
  let conditionIssueNotes = "";

  matchingGRNs.forEach(grn => {
    if (grn.isUnreadable || grn.qtyReceived === null || isNaN(grn.qtyReceived)) {
      hasUnreadableGrnData = true;
      unreadableGrnNotes.push(`GRN ${grn.grnNumber || 'record'} quantity received could not be read (raw value: "${grn.rawQtyReceived ?? ''}")`);
    } else {
      totalGrnQty += grn.qtyReceived;
    }

    if (grn.condition && grn.condition.toLowerCase() !== "good" && grn.condition.toLowerCase() !== "ok") {
      hasConditionIssue = true;
      conditionIssueNotes = grn.condition;
    }
  });

  let totalInvQty = 0;
  let totalInvAmount = invoice.totalDue;
  invoice.lineItems.forEach(item => {
    totalInvQty += item.quantity;
  });

  let primaryStatus: MatchStatus = "clean_match";
  let primaryExplanation = `The invoiced quantity (${totalInvQty}) matches the received quantity (${totalGrnQty}), and prices align with PO ${poRef}. Items were received in good condition.`;
  let recommendedAction = "This invoice is clear for processing.";
  let financialImpact = 0;

  // Check Unreadable / Missing CSV Data first
  if (hasUnreadableGrnData || hasUnreadablePoData) {
    primaryStatus = "quantity_mismatch";
    const allUnreadableNotes = [...unreadableGrnNotes, ...unreadablePoNotes].join("; ");
    primaryExplanation = `Quantity comparison cannot be completed due to missing or unreadable data in the uploaded records: ${allUnreadableNotes}. Please check the CSV encoding or column headers.`;
    recommendedAction = "Inspect the uploaded PO or GRN CSV file for missing data or syntax errors, then re-upload.";
  }
  // Check Condition Issue next as it overrides quantity match
  else if (hasConditionIssue) {
    primaryStatus = "condition_issue";
    primaryExplanation = `The Goods Received Note indicates an issue with the received items: "${conditionIssueNotes}".`;
    recommendedAction = "Hold payment. Contact the supplier to arrange a return, replacement, or credit note.";
  }
  // Check Quantity Mismatch
  else if (totalInvQty > totalGrnQty) {
    const averageInvPrice = totalInvAmount / (totalInvQty || 1);
    const impact = (totalInvQty - totalGrnQty) * averageInvPrice;
    primaryStatus = "quantity_mismatch";
    primaryExplanation = `The invoice charges for ${totalInvQty} units, but only ${totalGrnQty} units were received on the GRN (out of ${totalPoQty} ordered). Difference: ${totalInvQty - totalGrnQty} units.`;
    recommendedAction = "Request a revised invoice from the supplier matching the actual received quantity.";
    financialImpact = parseFloat(impact.toFixed(2));
  }
  // Check Price / Amount
  else {
    let priceMismatchFound = false;
    let priceMismatchExplanation = "";
    let impactAmount = 0;

    for (const invLine of invoice.lineItems) {
      const matchingPoLine = matchingPOs.find(po => po.itemDescription.toLowerCase() === invLine.description.toLowerCase());
      
      if (matchingPoLine) {
        if (invLine.unitPrice > matchingPoLine.unitPrice) {
          priceMismatchFound = true;
          priceMismatchExplanation = `Item "${invLine.description}" is billed at $${invLine.unitPrice.toFixed(2)}, which is higher than the PO price of $${matchingPoLine.unitPrice.toFixed(2)}.`;
          impactAmount = (invLine.unitPrice - matchingPoLine.unitPrice) * invLine.quantity;
          break; // found one mismatch
        }
      }
    }

    if (!priceMismatchFound) {
      if (totalInvAmount > totalPoAmount) {
        priceMismatchFound = true;
        priceMismatchExplanation = `Total invoice amount ($${totalInvAmount.toFixed(2)}) exceeds the total PO amount ($${totalPoAmount.toFixed(2)}).`;
        impactAmount = totalInvAmount - totalPoAmount;
      }
    }

    if (priceMismatchFound) {
      primaryStatus = "price_mismatch";
      primaryExplanation = priceMismatchExplanation;
      recommendedAction = "Clarify the price discrepancy with the supplier. Do not approve until price is corrected or a new PO is issued.";
      financialImpact = parseFloat(impactAmount.toFixed(2));
    }
  }

  // Combine explanations
  let finalExplanation = primaryExplanation;
  if (duplicateExplanation) {
    if (primaryStatus === "clean_match") {
       primaryStatus = "possible_duplicate";
       finalExplanation = `This invoice matches PO quantities and prices perfectly, BUT ${duplicateExplanation}.`;
       recommendedAction = "Verify if this invoice has already been processed or paid to avoid double payment.";
    } else {
       finalExplanation += ` Additionally, ${duplicateExplanation}.`;
    }
  }

  return {
    status: primaryStatus,
    additionalFlags,
    explanation: finalExplanation,
    recommendedAction,
    autoApprove: primaryStatus === "clean_match" && additionalFlags.length === 0,
    financialImpact: financialImpact > 0 ? financialImpact : undefined,
  };
}
