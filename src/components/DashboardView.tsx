import React from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  FileCheck2, 
  TrendingUp, 
  DollarSign, 
  ArrowRight, 
  Clock, 
  ShieldCheck, 
  AlertCircle,
  FileText,
  Upload,
  Plus
} from 'lucide-react';
import { HistoryItem } from '../types';
import { getStatusColorBadge, getStatusLabel } from '../utils';

interface DashboardViewProps {
  history: HistoryItem[];
  posCount: number;
  grnsCount: number;
  onNavigateToQueue: () => void;
  onNavigateToHistory: () => void;
  onNavigateToReports: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  history,
  posCount,
  grnsCount,
  onNavigateToQueue,
  onNavigateToHistory,
  onNavigateToReports
}) => {
  const totalInvoices = history.length;
  const cleanMatches = history.filter(h => h.status === 'clean_match');
  const issues = history.filter(h => h.status !== 'clean_match');

  const totalValue = history.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
  const cleanValue = cleanMatches.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
  const issueValue = issues.reduce((sum, item) => sum + (item.totalAmount || 0), 0);

  const cleanRate = totalInvoices > 0 ? Math.round((cleanMatches.length / totalInvoices) * 100) : 0;

  // Breakdown counts
  const qtyMismatches = history.filter(h => h.status === 'quantity_mismatch').length;
  const priceMismatches = history.filter(h => h.status === 'price_mismatch').length;
  const conditionIssues = history.filter(h => h.status === 'condition_issue').length;
  const duplicates = history.filter(h => 
    h.status === 'possible_duplicate' || 
    h.result?.additionalFlags?.includes('possible_duplicate') ||
    (h as any).additionalFlags?.includes('possible_duplicate')
  ).length;
  const noPoFound = history.filter(h => h.status === 'no_po_found').length;

  return (
    <div className="flex-1 h-full overflow-y-auto p-6 md:p-8 space-y-8 bg-slate-50 dark:bg-[#0D0D17] text-slate-800 dark:text-slate-100">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-amber-100/90 via-yellow-50/80 to-amber-100/90 dark:from-purple-950 dark:via-[#1a1830] dark:to-[#0D0D17] border border-amber-300/80 dark:border-purple-900/40 p-6 md:p-8 rounded-2xl text-slate-900 dark:text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-amber-400/15 dark:bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400/30 border border-amber-400/50 text-amber-950 dark:bg-purple-500/20 dark:border-purple-400/30 dark:text-purple-300 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-800 dark:text-purple-300" />
            Boon Huat Accounts Payable Workspace
          </div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-purple-200">
            AP Reconciliation Overview
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm max-w-xl">
            Real-time automated 3-way matching engine for Purchase Orders, Goods Received Notes, and Invoices.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            onClick={onNavigateToQueue}
            className="flex items-center gap-2 px-5 py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-500 dark:text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-yellow-500/20 dark:shadow-purple-900/30 active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Process New Invoice
          </button>
          <button
            onClick={onNavigateToReports}
            className="flex items-center gap-2 px-4 py-3 bg-white/80 hover:bg-white text-slate-800 border border-slate-300/80 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white dark:border-white/20 rounded-xl font-semibold text-xs transition-all cursor-pointer shadow-xs"
          >
            <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            Financial Summary
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Total Processed */}
        <div className="p-5 bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 dark:text-purple-300 uppercase tracking-wider">
              Total Invoices
            </span>
            <div className="p-2.5 bg-amber-100 dark:bg-purple-950/60 rounded-xl text-amber-800 dark:text-purple-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {totalInvoices}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
              ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Total Invoiced
            </div>
          </div>
        </div>

        {/* Clean Match Rate */}
        <div className="p-5 bg-white dark:bg-[#18162A] rounded-2xl border border-emerald-200 dark:border-emerald-900/50 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              Clean Match Rate
            </span>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              {cleanRate}%
            </div>
            <div className="text-xs text-emerald-700/80 dark:text-emerald-400/80 font-mono mt-1">
              {cleanMatches.length} Clean (${cleanValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
            </div>
          </div>
        </div>

        {/* Issues Flagged */}
        <div className="p-5 bg-white dark:bg-[#18162A] rounded-2xl border border-amber-200 dark:border-amber-900/50 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Discrepancies Flagged
            </span>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
              {issues.length}
            </div>
            <div className="text-xs text-amber-700/80 dark:text-amber-400/80 font-mono mt-1">
              ${issueValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Flagged for Review
            </div>
          </div>
        </div>

        {/* Reference Data Status */}
        <div className="p-5 bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 dark:text-purple-300 uppercase tracking-wider">
              Reference Files
            </span>
            <div className="p-2.5 bg-amber-100 dark:bg-purple-950/60 rounded-xl text-amber-800 dark:text-purple-400">
              <Upload className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex justify-between">
              <span>POs Loaded:</span>
              <span className="font-mono font-bold text-amber-800 dark:text-purple-400">{posCount} records</span>
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex justify-between">
              <span>GRNs Loaded:</span>
              <span className="font-mono font-bold text-amber-800 dark:text-purple-400">{grnsCount} records</span>
            </div>
          </div>
        </div>
      </div>

      {/* Discrepancy Categories & Quick Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Discrepancy Breakdown */}
        <div className="lg:col-span-2 bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-amber-900 dark:text-purple-300">
                Discrepancy & Match Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Categorized reconciliation results across processed invoice batches
              </p>
            </div>
            <button
              onClick={onNavigateToReports}
              className="text-xs font-bold text-amber-800 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Clean Match</span>
              <div className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">{cleanMatches.length}</div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Qty Mismatch</span>
              <div className="text-lg font-black font-mono text-amber-600 dark:text-amber-400">{qtyMismatches}</div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Price Mismatch</span>
              <div className="text-lg font-black font-mono text-amber-600 dark:text-amber-400">{priceMismatches}</div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Damaged Goods</span>
              <div className="text-lg font-black font-mono text-rose-600 dark:text-rose-400">{conditionIssues}</div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Duplicate Flag</span>
              <div className="text-lg font-black font-mono text-amber-700 dark:text-purple-400">{duplicates}</div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">No PO Found</span>
              <div className="text-lg font-black font-mono text-amber-700 dark:text-purple-300">{noPoFound}</div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Recent Activity */}
        <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-amber-900 dark:text-purple-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-700 dark:text-purple-400" />
                Recent History
              </h3>
              <button
                onClick={onNavigateToHistory}
                className="text-xs font-bold text-amber-800 dark:text-purple-400 hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            {history.length === 0 ? (
              <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs">
                No invoices processed yet.
              </div>
            ) : (
              <div className="space-y-3">
                {history.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {item.supplier || 'Unknown Supplier'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        Inv #{item.invoiceNumber} • PO #{item.poReference || 'N/A'}
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0 gap-1">
                      <span className="font-black font-mono text-slate-900 dark:text-white">
                        ${(item.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className={getStatusColorBadge(item.status)}>
                        {getStatusLabel(item.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onNavigateToHistory}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer text-center"
          >
            Open Payment History Table
          </button>
        </div>
      </div>
    </div>
  );
};
