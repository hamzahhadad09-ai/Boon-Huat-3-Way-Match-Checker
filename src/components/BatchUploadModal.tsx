import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  RefreshCw, 
  Sparkles, 
  Layers, 
  X, 
  Check, 
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Cpu
} from 'lucide-react';
import { InvoiceData } from '../types';

export interface BatchFileItem {
  id: string;
  file: File;
  filename: string;
  size: number;
  status: 'pending' | 'extracting' | 'extracted' | 'failed';
  extractedData?: InvoiceData;
  error?: string;
  extractedByModel?: string;
  retryAttempt?: number;
}

interface ModelPacingInfo {
  model: string;
  count: number;
  max: number;
  secondsUntilNextSlot: number;
}

interface BatchUploadModalProps {
  files: File[];
  isOpen: boolean;
  onClose: () => void;
  onBatchComplete: (successfulInvoices: InvoiceData[]) => void;
}

export function BatchUploadModal({ files, isOpen, onClose, onBatchComplete }: BatchUploadModalProps) {
  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [phase, setPhase] = useState<'idle' | 'extracting' | 'matching' | 'complete'>('idle');
  const [currentFileIndex, setCurrentFileIndex] = useState<number>(0);
  const isProcessingRef = useRef<boolean>(false);

  const [pacingData, setPacingData] = useState<ModelPacingInfo[]>([
    { model: 'gemini-3.6-flash', count: 0, max: 5, secondsUntilNextSlot: 0 },
    { model: 'gemini-3.5-flash', count: 0, max: 5, secondsUntilNextSlot: 0 },
    { model: 'gemini-3.1-flash-lite', count: 0, max: 5, secondsUntilNextSlot: 0 }
  ]);

  // Poll /api/pacing-status to reflect live real-time rate limiter counts and countdown timers
  useEffect(() => {
    if (!isOpen) return;

    const fetchPacing = async () => {
      try {
        const res = await fetch("/api/pacing-status");
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.models)) {
            setPacingData(data.models);
          }
        }
      } catch {
        // Ignore transient fetch errors
      }
    };

    fetchPacing();
    const interval = setInterval(fetchPacing, 800);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Initialize batch items when new files are passed
  useEffect(() => {
    if (isOpen && files.length > 0) {
      const initialItems: BatchFileItem[] = files.map((file, idx) => ({
        id: `batch-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        file,
        filename: file.name,
        size: file.size,
        status: 'pending'
      }));
      setItems(initialItems);
      setPhase('extracting');
      setCurrentFileIndex(0);
      isProcessingRef.current = false;
    }
  }, [files, isOpen]);

  // Phase 1: Batch Extraction Loop with 20s timeout, per-file try-catch, and 2 automatic retries for network failures
  useEffect(() => {
    if (phase !== 'extracting' || items.length === 0 || isProcessingRef.current) return;

    const isNetworkOrTimeoutError = (err: any, status?: number): boolean => {
      if (!err) return false;
      if (err.name === 'AbortError') return true;
      const msg = (err.message || '').toLowerCase();
      if (
        msg.includes('abort') || 
        msg.includes('timed out') || 
        msg.includes('timeout') || 
        msg.includes('failed to fetch') || 
        msg.includes('network') || 
        msg.includes('connection') ||
        msg.includes('econnreset') ||
        msg.includes('etimedout')
      ) {
        return true;
      }
      if (status === 502 || status === 503 || status === 504) return true;
      return false;
    };

    const processBatch = async () => {
      isProcessingRef.current = true;

      // Create a shallow copy array we update item by item
      let currentItems = [...items];

      for (let i = 0; i < currentItems.length; i++) {
        const item = currentItems[i];
        if (item.status !== 'pending') continue;

        setCurrentFileIndex(i + 1);

        let attempt = 0;
        const maxRetries = 2; // Up to 2 retries (3 attempts total)
        let isSuccess = false;

        while (attempt <= maxRetries && !isSuccess) {
          attempt++;

          // If this is a retry attempt, set status note and delay 3 seconds
          if (attempt > 1) {
            currentItems = currentItems.map((it, idx) => 
              idx === i ? { 
                ...it, 
                status: 'extracting' as const, 
                retryAttempt: attempt - 1 
              } : it
            );
            setItems([...currentItems]);

            await new Promise((r) => setTimeout(r, 3000));
          } else {
            currentItems = currentItems.map((it, idx) => 
              idx === i ? { ...it, status: 'extracting' as const, retryAttempt: undefined } : it
            );
            setItems([...currentItems]);
          }

          try {
            const formData = new FormData();
            formData.append("file", item.file);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => {
              controller.abort();
            }, 20000); // 20 second timeout per file requirement

            let res: Response;
            let resStatus: number | undefined;
            try {
              res = await fetch("/api/extract", {
                method: "POST",
                body: formData,
                signal: controller.signal
              });
              resStatus = res.status;
            } catch (fetchErr: any) {
              fetchErr.isFetchError = true;
              throw fetchErr;
            } finally {
              clearTimeout(timeoutId);
            }

            if (!res.ok) {
              let errorMsg = `Server returned status ${res.status}`;
              try {
                const errJson = await res.json();
                errorMsg = errJson.error || errJson.message || errorMsg;
              } catch {
                // Ignore json parse error on error response
              }
              const httpErr: any = new Error(errorMsg);
              httpErr.status = resStatus;
              throw httpErr;
            }

            let jsonResult: any;
            try {
              jsonResult = await res.json();
            } catch (jsonErr: any) {
              throw new Error("Server returned non-JSON response. Failed to extract structured invoice data.");
            }

            if (!jsonResult || typeof jsonResult !== 'object') {
              throw new Error("Extracted payload is not a valid JSON object.");
            }

            const extractedModel = jsonResult._extractedByModel || 'gemini-flash';
            delete jsonResult._extractedByModel;

            // Mark item as successfully extracted
            currentItems = currentItems.map((it, idx) => 
              idx === i ? {
                ...it,
                status: 'extracted' as const,
                extractedData: jsonResult as InvoiceData,
                extractedByModel: extractedModel,
                retryAttempt: undefined,
                error: undefined
              } : it
            );
            setItems([...currentItems]);
            isSuccess = true;

          } catch (err: any) {
            console.error(`[BatchProcessor] Extraction attempt ${attempt} failed for file ${item.filename}:`, err);
            let failureReason = err.message || "Extraction failed";
            if (err.name === 'AbortError' || failureReason.includes('abort')) {
              failureReason = "Extraction timed out after 20 seconds. Model took too long to respond.";
            }

            const canRetry = attempt <= maxRetries && (err.isFetchError || isNetworkOrTimeoutError(err, err.status));

            if (!canRetry) {
              // Mark item as failed permanently
              currentItems = currentItems.map((it, idx) => 
                idx === i ? {
                  ...it,
                  status: 'failed' as const,
                  error: failureReason,
                  retryAttempt: undefined
                } : it
              );
              setItems([...currentItems]);
              break; // Exit retry loop for this file
            }
          }
        }
      }

      // Phase 1 finished! Transition to Phase 2: Local 3-Way Matching & Duplicate Detection Pass
      setPhase('matching');

      const successfulItems = currentItems
        .filter(it => it.status === 'extracted' && it.extractedData)
        .map(it => it.extractedData!);

      if (successfulItems.length > 0) {
        // Run Phase 2: local pass for matching and duplicate detection across the batch
        onBatchComplete(successfulItems);
      }

      setPhase('complete');
      isProcessingRef.current = false;
    };

    processBatch();
  }, [phase, items]);

  // Handler for "Retry Failed Invoices Only"
  const handleRetryFailed = () => {
    if (isProcessingRef.current) return;

    setItems(prevItems => 
      prevItems.map(it => 
        it.status === 'failed' 
          ? { ...it, status: 'pending' as const, error: undefined, retryAttempt: undefined } 
          : it
      )
    );
    setPhase('extracting');
  };

  if (!isOpen) return null;

  const totalCount = items.length;
  const extractedCount = items.filter(i => i.status === 'extracted').length;
  const failedCount = items.filter(i => i.status === 'failed').length;
  const processedCount = extractedCount + failedCount;
  const progressPercent = totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[85vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-600 dark:text-purple-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Batch Invoice Processing</span>
                {phase === 'extracting' && (
                  <span className="text-[10px] uppercase tracking-wide font-extrabold px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 rounded-full flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Phase 1: Rate-Paced AI Extraction
                  </span>
                )}
                {phase === 'matching' && (
                  <span className="text-[10px] uppercase tracking-wide font-extrabold px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3 animate-spin" /> Phase 2: Local 3-Way Match
                  </span>
                )}
                {phase === 'complete' && (
                  <span className="text-[10px] uppercase tracking-wide font-extrabold px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Batch Complete
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Round-robin model rotation across Gemini Flash models (5 req/min free-tier pacing)
              </p>
            </div>
          </div>

          {phase === 'complete' && (
            <button 
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Progress Bar Banner */}
        <div className="px-6 py-3 bg-purple-50/50 dark:bg-purple-950/20 border-b border-purple-100 dark:border-purple-900/30 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-purple-900 dark:text-purple-300">
              {phase === 'extracting' ? `Extracting file ${currentFileIndex} of ${totalCount}...` : 
               phase === 'matching' ? `Running 3-way matching pass across ${extractedCount} extracted invoice(s)...` : 
               `Processed ${processedCount} of ${totalCount} invoices`}
            </span>
            <span className="font-bold font-mono text-purple-700 dark:text-purple-400">{progressPercent}%</span>
          </div>

          <div className="w-full h-2 bg-purple-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-600 to-fuchsia-500 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Live Per-Model Free Tier Quotas & Pacing Monitor */}
        <div className="px-6 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Model Quota Monitors (Strict 5 req / 60s window per model)</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Live Sync</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {pacingData.map((m) => {
              const isFull = m.count >= m.max;
              const usagePercent = Math.min(100, Math.round((m.count / m.max) * 100));

              return (
                <div 
                  key={m.model}
                  className={`p-2.5 rounded-xl border text-xs flex flex-col gap-1.5 transition-all ${
                    isFull 
                      ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80' 
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200 truncate" title={m.model}>
                      {m.model}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isFull
                        ? 'bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-100'
                        : m.count > 0 
                        ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}>
                      {m.count} / {m.max} req
                    </span>
                  </div>

                  {/* Meter Bar */}
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 rounded-full ${
                        isFull ? 'bg-amber-500' : 'bg-purple-500'
                      }`}
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    {isFull ? (
                      <span className="text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3 animate-pulse" />
                        Next slot in {m.secondsUntilNextSlot}s
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        {m.max - m.count} slot(s) open
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {items.map((item, idx) => (
            <div 
              key={item.id}
              className={`p-3.5 rounded-xl border transition-all ${
                item.status === 'extracting' 
                  ? 'bg-purple-50/40 dark:bg-purple-950/20 border-purple-300 dark:border-purple-800 ring-1 ring-purple-500/30' 
                  : item.status === 'extracted'
                  ? 'bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40'
                  : item.status === 'failed'
                  ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2 rounded-lg shrink-0 ${
                    item.status === 'extracted' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400' :
                    item.status === 'failed' ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-400' :
                    item.status === 'extracting' ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-400' :
                    'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                  }`}>
                    <FileText className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.filename}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        ({(item.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>

                    {/* Status details */}
                    {item.status === 'pending' && (
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Queued for extraction</span>
                      </div>
                    )}

                    {item.status === 'extracting' && (
                      <div className="text-xs text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mt-0.5 font-medium">
                        <Loader2 className="w-3 h-3 animate-spin text-purple-500" />
                        <span>
                          {item.retryAttempt 
                            ? `Network issue detected. Retrying attempt ${item.retryAttempt + 1} of 3 (3s delay)...` 
                            : `Extracting invoice fields via Gemini Flash... (20s timeout)`}
                        </span>
                      </div>
                    )}

                    {item.status === 'extracted' && item.extractedData && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 font-medium">
                        <span>Invoice #{item.extractedData.invoiceNumber || 'N/A'}</span>
                        <span>•</span>
                        <span>{item.extractedData.supplierName || 'Unknown Supplier'}</span>
                        <span>•</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          ${(item.extractedData.totalDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                        {item.extractedByModel && (
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 px-1.5 py-0.2 rounded font-mono">
                            {item.extractedByModel}
                          </span>
                        )}
                      </div>
                    )}

                    {item.status === 'failed' && (
                      <div className="text-xs text-rose-600 dark:text-rose-400 mt-1 font-medium bg-rose-50 dark:bg-rose-950/50 p-2 rounded-lg border border-rose-200 dark:border-rose-900/50">
                        {item.error || 'Failed to extract invoice data.'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Badge */}
                <div className="shrink-0">
                  {item.status === 'pending' && (
                    <span className="px-2.5 py-1 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-full">
                      Pending
                    </span>
                  )}
                  {item.status === 'extracting' && (
                    <span className="px-2.5 py-1 bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300 text-xs font-bold rounded-full flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Extracting
                    </span>
                  )}
                  {item.status === 'extracted' && (
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 text-xs font-bold rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Extracted
                    </span>
                  )}
                  {item.status === 'failed' && (
                    <span className="px-2.5 py-1 bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300 text-xs font-bold rounded-full flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" />
                      Failed
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer & Batch Summary */}
        <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="text-slate-400">Total:</span>
              <span className="font-bold">{totalCount}</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              <span>Extracted:</span>
              <span className="font-bold">{extractedCount}</span>
            </div>
            {failedCount > 0 && (
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Failed:</span>
                <span className="font-bold">{failedCount}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {phase === 'complete' && failedCount > 0 && (
              <button
                onClick={handleRetryFailed}
                className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Failed ({failedCount})</span>
              </button>
            )}

            {phase === 'complete' && (
              <button
                onClick={onClose}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>View Results</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
