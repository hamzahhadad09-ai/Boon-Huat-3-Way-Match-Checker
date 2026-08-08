import React, { useState, useEffect } from 'react';
import { ChevronLeft, Save, AlertTriangle, Play, Edit3, X, Edit2, AlertCircle, Download, Check, ShieldCheck, Trash2 } from 'lucide-react';
import { HistoryItem, InvoiceData, MatchResult } from '../types';
import { getStatusColorBadge, getStatusLabel } from '../utils';

interface HistoryDetailViewProps {
  item: HistoryItem;
  onClose: () => void;
  onRerunMatch: (updatedData: InvoiceData) => void;
  onSaveOverride?: (itemId: string, decision: string, reason: string) => void;
  onDeleteInvoice?: (itemId: string) => void;
}

export function HistoryDetailView({ item, onClose, onRerunMatch, onSaveOverride, onDeleteInvoice }: HistoryDetailViewProps) {
  const [formData, setFormData] = useState<InvoiceData>(item.invoiceData);
  const [hasChanges, setHasChanges] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  // Manual Override states
  const [currentResult, setCurrentResult] = useState<MatchResult>(item.result);
  const [isOverriding, setIsOverriding] = useState(false);
  const [overrideDecision, setOverrideDecision] = useState<string>(
    item.result.overrideDecision || (item.result.autoApprove ? 'Approve for Payment' : 'Hold for Review')
  );
  const [overrideReason, setOverrideReason] = useState<string>(item.result.overrideReason || '');
  const [downloaded, setDownloaded] = useState(false);

  const overrideFormRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOverriding && overrideFormRef.current) {
      setTimeout(() => {
        overrideFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }
  }, [isOverriding]);

  useEffect(() => {
    // Check for changes deeply
    setHasChanges(JSON.stringify(formData) !== JSON.stringify(item.invoiceData));
  }, [formData, item.invoiceData]);

  useEffect(() => {
    setCurrentResult(item.result);
    if (item.result.overrideDecision) {
      setOverrideDecision(item.result.overrideDecision);
    }
    if (item.result.overrideReason) {
      setOverrideReason(item.result.overrideReason);
    }
  }, [item]);

  const handleClose = () => {
    if (hasChanges) {
      setShowConfirmClose(true);
    } else {
      onClose();
    }
  };

  const handleConfirmClose = () => {
    setShowConfirmClose(false);
    onClose();
  };

  const handleInputChange = (field: keyof InvoiceData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLineItemChange = (index: number, field: keyof InvoiceData['lineItems'][0], value: any) => {
    setFormData(prev => {
      const newLineItems = [...prev.lineItems];
      newLineItems[index] = { ...newLineItems[index], [field]: value };
      return { ...prev, lineItems: newLineItems };
    });
  };

  const handleDownloadPaymentTracker = () => {
    const invNum = formData.invoiceNumber || item.invoiceNumber || 'invoice';
    const outputJSON = {
      invoiceNumber: invNum,
      supplierName: formData.supplierName || item.supplier,
      poReference: formData.poReference || item.poReference,
      invoiceDate: formData.invoiceDate,
      dueDate: formData.dueDate,
      totalDue: formData.totalDue,
      matchStatus: currentResult.status,
      autoApprove: currentResult.autoApprove,
      explanation: currentResult.explanation,
      recommendedAction: currentResult.recommendedAction,
      financialImpact: currentResult.financialImpact,
      ...(currentResult.humanOverride && {
        humanOverride: currentResult.humanOverride,
        overrideDecision: currentResult.overrideDecision,
        overrideReason: currentResult.overrideReason
      })
    };

    const fileName = `${invNum.trim().replace(/[/\\?%*:|"<>]/g, '_')}-result.json`;
    const jsonStr = JSON.stringify(outputJSON, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  const handleConfirmAIDecision = () => {
    const defaultDecision = currentResult.autoApprove ? 'Approve for Payment' : 'Hold for Review';
    const defaultReason = 'Confirmed AI Decision without changes.';
    
    const updatedResult: MatchResult = {
      ...currentResult,
      humanOverride: true,
      overrideDecision: defaultDecision,
      overrideReason: defaultReason
    };

    setCurrentResult(updatedResult);
    setOverrideDecision(defaultDecision);
    setOverrideReason(defaultReason);
    setIsOverriding(false);

    if (onSaveOverride) {
      onSaveOverride(item.id, defaultDecision, defaultReason);
    }
  };

  const handleOverrideSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!overrideReason.trim()) return;

    const decisionToSave = overrideDecision;
    const reasonToSave = overrideReason.trim();

    const updatedResult: MatchResult = {
      ...currentResult,
      humanOverride: true,
      overrideDecision: decisionToSave,
      overrideReason: reasonToSave
    };

    setCurrentResult(updatedResult);
    setIsOverriding(false);

    if (onSaveOverride) {
      onSaveOverride(item.id, decisionToSave, reasonToSave);
    }
  };

  const FieldEditor = ({ 
    label, 
    value, 
    originalValue, 
    onChange, 
    type = "text",
    fieldNote
  }: { 
    label: string, 
    value: string | number, 
    originalValue: string | number, 
    onChange: (val: string | number) => void,
    type?: string,
    fieldNote?: string
  }) => {
    const isEdited = value !== originalValue || Boolean(fieldNote);
    const tagText = fieldNote || "Edited by user";
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{label}</label>
          {isEdited && (
            <span className="text-[9px] px-1.5 py-0.5 bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-sm font-bold flex items-center gap-1">
              <Edit2 className="w-2.5 h-2.5"/> {tagText}
            </span>
          )}
        </div>
        <input 
          type={type}
          value={value ?? ''}
          onChange={(e) => onChange(type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
          className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-300 dark:border-purple-900/40 rounded-lg p-2.5 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all hover:bg-slate-200/50 dark:hover:bg-slate-900"
        />
      </div>
    );
  };

  const origData = item.invoiceData.originalValues || item.invoiceData;
  const editNotes = item.invoiceData.editedFieldsNote || {};

  return (
    <div className="flex flex-col min-h-full pb-32 bg-slate-50 dark:bg-[#0D0D17] text-slate-800 dark:text-slate-200">
      <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-200 dark:border-purple-900/30">
        <div className="flex items-center gap-4">
          <button 
            onClick={handleClose}
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              History Detail
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${
                item.status === 'clean_match' ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/20' :
                item.status === 'no_po_found' ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/20' :
                'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/20'
              }`}>
                {getStatusLabel(item.status)}
              </span>
              {(item.status === 'possible_duplicate' || currentResult.additionalFlags?.includes('possible_duplicate')) && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full border border-purple-500/30 text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/20 flex items-center gap-1 shrink-0" title="Duplicate invoice">
                  <AlertCircle className="w-3 h-3" />
                  Duplicate
                </span>
              )}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">Processed on {new Date(item.timestamp).toLocaleString()}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {hasChanges && (
            <button 
              onClick={() => onRerunMatch(formData)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-purple-900/20 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Re-run 3-Way Match
            </button>
          )}
          {onDeleteInvoice && (
            <button
              onClick={() => {
                if (window.confirm(`Are you sure you want to delete Invoice #${item.invoiceNumber}? This action will be logged in the audit trail.`)) {
                  onDeleteInvoice(item.id);
                  onClose();
                }
              }}
              className="flex items-center gap-2 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded-lg text-sm font-bold transition-all cursor-pointer"
              title="Delete Invoice"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Invoice</span>
            </button>
          )}
        </div>
      </div>

      {showConfirmClose && (
        <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700/50 rounded-xl flex items-start justify-between">
          <div className="flex gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">Unsaved Edits</h4>
              <p className="text-xs text-amber-800 dark:text-amber-400/80 mt-1">You have made changes to the invoice data. These will be lost if you leave without re-running the match.</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => setShowConfirmClose(false)} className="px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800/50 rounded-lg transition-colors cursor-pointer">Cancel</button>
            <button onClick={handleConfirmClose} className="px-3 py-1.5 bg-amber-600 text-white text-xs font-bold rounded-lg hover:bg-amber-500 transition-colors shadow-lg cursor-pointer">Discard Changes</button>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8 pb-12">
        {/* Left: Invoice Data Editor */}
        <div className="flex-1 space-y-8">
          <div className="bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-sm dark:shadow-none">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-slate-500 dark:text-slate-400" /> Editable Invoice Data
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <FieldEditor label="Supplier Name" value={formData.supplierName} originalValue={origData.supplierName} fieldNote={editNotes['supplierName']} onChange={(v) => handleInputChange('supplierName', v)} />
              <FieldEditor label="Invoice Number" value={formData.invoiceNumber} originalValue={origData.invoiceNumber} fieldNote={editNotes['invoiceNumber']} onChange={(v) => handleInputChange('invoiceNumber', v)} />
              <FieldEditor label="PO Reference" value={formData.poReference} originalValue={origData.poReference} fieldNote={editNotes['poReference']} onChange={(v) => handleInputChange('poReference', v)} />
              <FieldEditor label="Total Due" value={formData.totalDue} originalValue={origData.totalDue} fieldNote={editNotes['totalDue']} type="number" onChange={(v) => handleInputChange('totalDue', v)} />
              <FieldEditor label="Invoice Date" value={formData.invoiceDate} originalValue={origData.invoiceDate} fieldNote={editNotes['invoiceDate']} onChange={(v) => handleInputChange('invoiceDate', v)} />
              <FieldEditor label="Due Date" value={formData.dueDate} originalValue={origData.dueDate} fieldNote={editNotes['dueDate']} onChange={(v) => handleInputChange('dueDate', v)} />
            </div>

            <div className="mt-8">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Line Items</h4>
              <div className="space-y-4">
                {formData.lineItems.map((line, idx) => {
                  const origLine = origData.lineItems?.[idx] || line;
                  return (
                    <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-700/50 rounded-lg grid grid-cols-12 gap-4">
                      <div className="col-span-12 sm:col-span-4">
                        <FieldEditor label="Description" value={line.description} originalValue={origLine.description} fieldNote={editNotes[`lineItems.${idx}.description`]} onChange={(v) => handleLineItemChange(idx, 'description', v)} />
                      </div>
                      <div className="col-span-12 sm:col-span-2">
                        <FieldEditor label="PO Ref" value={line.poRef} originalValue={origLine.poRef} fieldNote={editNotes[`lineItems.${idx}.poRef`]} onChange={(v) => handleLineItemChange(idx, 'poRef', v)} />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <FieldEditor label="Qty" value={line.quantity} originalValue={origLine.quantity} fieldNote={editNotes[`lineItems.${idx}.quantity`]} type="number" onChange={(v) => handleLineItemChange(idx, 'quantity', v)} />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <FieldEditor label="Price" value={line.unitPrice} originalValue={origLine.unitPrice} fieldNote={editNotes[`lineItems.${idx}.unitPrice`]} type="number" onChange={(v) => handleLineItemChange(idx, 'unitPrice', v)} />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <FieldEditor label="Amount" value={line.amount} originalValue={origLine.amount} fieldNote={editNotes[`lineItems.${idx}.amount`]} type="number" onChange={(v) => handleLineItemChange(idx, 'amount', v)} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        
        {/* Right: Match Result & Manual Override Panel */}
        <div className="w-full lg:w-[420px] flex flex-col gap-6 shrink-0">
          <div className="bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl p-6 shadow-lg dark:shadow-xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Match Result & Recommendation</h3>
            <p className="text-slate-800 dark:text-slate-300 text-sm leading-relaxed mb-6 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700/50">
              {currentResult.explanation}
            </p>
            
            <div className="flex flex-col gap-1 mb-6">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Recommended Action</span>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{currentResult.recommendedAction}</span>
            </div>

            {currentResult.additionalFlags && currentResult.additionalFlags.length > 0 && (
              <div className="mb-6 p-4 bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 dark:border-amber-500/40 rounded-xl flex flex-col gap-2">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Secondary Warnings ({currentResult.additionalFlags.length})
                </span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {currentResult.additionalFlags.map((flag, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 rounded-md text-xs font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                      {flag === 'possible_duplicate' ? 'Possible Duplicate Detected' : flag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Current Saved Human Decision Box */}
            {currentResult.humanOverride && !isOverriding && (
              <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-500/20 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest block">Human Decision Recorded</span>
                  <button
                    onClick={() => setIsOverriding(true)}
                    className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-bold"
                  >
                    Edit Decision
                  </button>
                </div>
                <span className="text-sm font-bold text-purple-900 dark:text-purple-200 block mb-2">{currentResult.overrideDecision}</span>
                <span className="text-xs text-purple-700 dark:text-purple-300/90 italic block leading-relaxed">"{currentResult.overrideReason}"</span>
              </div>
            )}

            {/* Controls Bar when NOT editing override */}
            {!isOverriding && (
              <div className="flex flex-col gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleDownloadPaymentTracker}
                    className={`flex-1 px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                      downloaded 
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-400' 
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {downloaded ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Download className="w-3.5 h-3.5" />}
                    <span>{downloaded ? 'Downloaded!' : 'Download for Payment Tracker'}</span>
                  </button>

                  <button 
                    onClick={() => setIsOverriding(true)}
                    className="flex-1 px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer text-center"
                  >
                    {currentResult.humanOverride ? 'Edit Override' : 'Override Decision'}
                  </button>
                </div>

                {!currentResult.humanOverride && (
                  <button 
                    onClick={handleConfirmAIDecision}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-md shadow-emerald-900/20 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    Confirm AI Decision
                  </button>
                )}
              </div>
            )}

            {/* Manual Override Editor Form */}
            {isOverriding && (
              <div ref={overrideFormRef} className="mt-2 p-5 rounded-xl bg-slate-50 dark:bg-[#131224] border border-slate-200 dark:border-purple-900/30 animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-4">
                  <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-500" />
                    Manual Override
                  </h5>
                  <button
                    onClick={() => setIsOverriding(false)}
                    className="p-1 text-slate-400 hover:text-slate-200 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleOverrideSubmit} className="flex flex-col gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">New Decision</label>
                    <select 
                      value={overrideDecision} 
                      onChange={(e) => setOverrideDecision(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-[#18162A] border border-slate-300 dark:border-purple-900/40 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                    >
                      <option value="Approve for Payment">Approve for Payment</option>
                      <option value="Hold for Review">Hold for Review</option>
                      <option value="Reject">Reject</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Reason for override *</label>
                    <textarea 
                      value={overrideReason} 
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Enter detailed reason for overriding AI recommendation..."
                      rows={3}
                      className="w-full p-3 bg-white dark:bg-[#18162A] border border-slate-300 dark:border-purple-900/40 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[90px] resize-y leading-relaxed"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2.5 mt-1">
                    <button 
                      type="button"
                      onClick={() => setIsOverriding(false)}
                      className="px-3.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={!overrideReason.trim()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-purple-900/20 cursor-pointer"
                    >
                      Save Override Changes
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

