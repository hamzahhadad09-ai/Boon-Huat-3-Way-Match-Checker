import React from 'react';
import { 
  FileText, 
  Download, 
  DollarSign, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  Building2, 
  PieChart, 
  BarChart3,
  ArrowUpRight,
  FileSpreadsheet
} from 'lucide-react';
import { HistoryItem } from '../types';
import { getStatusColorBadge, getStatusLabel } from '../utils';
import { exportToExcel } from '../excelExporter';

interface FinancialReportsViewProps {
  history: HistoryItem[];
  companyTitle: string;
}

export const FinancialReportsView: React.FC<FinancialReportsViewProps> = ({
  history,
  companyTitle
}) => {
  const totalInvoicedValue = history.reduce((sum, h) => sum + (h.totalAmount || 0), 0);
  const cleanMatches = history.filter(h => h.status === 'clean_match');
  const issues = history.filter(h => h.status !== 'clean_match');

  const approvedValue = cleanMatches.reduce((sum, h) => sum + (h.totalAmount || 0), 0);
  const discrepancyValue = issues.reduce((sum, h) => sum + (h.totalAmount || 0), 0);

  // Group by supplier
  const supplierStatsMap: Record<string, { totalInvoices: number; totalValue: number; cleanCount: number; issueCount: number }> = {};

  history.forEach((item) => {
    const supp = item.supplier || 'Unknown Supplier';
    if (!supplierStatsMap[supp]) {
      supplierStatsMap[supp] = { totalInvoices: 0, totalValue: 0, cleanCount: 0, issueCount: 0 };
    }
    supplierStatsMap[supp].totalInvoices += 1;
    supplierStatsMap[supp].totalValue += (item.totalAmount || 0);
    if (item.status === 'clean_match') {
      supplierStatsMap[supp].cleanCount += 1;
    } else {
      supplierStatsMap[supp].issueCount += 1;
    }
  });

  const suppliersList = Object.entries(supplierStatsMap).map(([name, stats]) => ({
    name,
    ...stats,
    cleanRate: stats.totalInvoices > 0 ? Math.round((stats.cleanCount / stats.totalInvoices) * 100) : 0
  })).sort((a, b) => b.totalValue - a.totalValue);

  const exportReportExcel = () => {
    if (history.length === 0) return;

    const data = suppliersList.map(s => {
      let statusLabel = 'On Track';
      if (s.cleanRate < 50) statusLabel = 'Action Needed';
      else if (s.cleanRate < 80 || s.issueCount > 0) statusLabel = 'Review';

      return {
        supplier: s.name,
        totalInvoices: s.totalInvoices,
        totalValue: `$${s.totalValue.toFixed(2)}`,
        cleanCount: s.cleanCount,
        issueCount: s.issueCount,
        cleanRateStr: `${s.cleanRate}%`,
        status: statusLabel
      };
    });

    exportToExcel({
      filename: 'Boon_Huat_Financial_Report_Export.xlsx',
      sheetName: 'Financial Report',
      data,
      columns: [
        { header: 'Supplier', key: 'supplier' },
        { header: 'Total Invoices', key: 'totalInvoices' },
        { header: 'Total Invoiced Value ($)', key: 'totalValue' },
        { header: 'Clean Match Count', key: 'cleanCount' },
        { header: 'Issues Count', key: 'issueCount' },
        { header: 'Clean Match Rate', key: 'cleanRateStr' },
        { header: 'Status', key: 'status' }
      ],
      statusKey: 'status'
    });
  };

  return (
    <div className="flex-1 h-full overflow-y-auto p-6 md:p-8 space-y-8 bg-slate-50 dark:bg-[#0D0D17] text-slate-800 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-purple-900/30 pb-6">
        <div>
          <h2 className="text-2xl font-black text-amber-900 dark:text-purple-300 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-amber-700 dark:text-purple-400" />
            Financial & AP Audit Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Reconciliation metrics and vendor performance summary for {companyTitle}
          </p>
        </div>

        <button
          onClick={exportReportExcel}
          disabled={history.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:text-white disabled:opacity-50 rounded-xl font-bold text-xs transition-all shadow-md shadow-yellow-500/20 dark:shadow-purple-900/20 cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export as Excel
        </button>
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 shadow-xs space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-purple-300 flex items-center justify-between">
            <span>Total Invoiced Volume</span>
            <DollarSign className="w-4 h-4 text-amber-700 dark:text-purple-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            ${totalInvoicedValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 font-medium">Across {history.length} processed invoices</div>
        </div>

        <div className="p-6 bg-white dark:bg-[#18162A] rounded-2xl border border-emerald-200 dark:border-emerald-900/50 shadow-xs space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
            <span>Clean Approved Amount</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            ${approvedValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-emerald-700/80 dark:text-emerald-400/80 font-medium">{cleanMatches.length} clean matches auto-verified</div>
        </div>

        <div className="p-6 bg-white dark:bg-[#18162A] rounded-2xl border border-amber-200 dark:border-amber-900/50 shadow-xs space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center justify-between">
            <span>Flagged Discrepancy Amount</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
            ${discrepancyValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-amber-700/80 dark:text-amber-400/80 font-medium">{issues.length} invoices requiring manual review</div>
        </div>
      </div>

      {/* Supplier Breakdown Table */}
      <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-amber-900 dark:text-purple-300 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-700 dark:text-purple-500" />
              Supplier Performance & Discrepancy Summary
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Reconciliation success rate broken down by vendor
            </p>
          </div>
        </div>

        {suppliersList.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No supplier activity recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-purple-900/30 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider bg-slate-50 dark:bg-[#131224]">
                  <th className="p-3">Supplier Name</th>
                  <th className="p-3 text-center">Total Invoices</th>
                  <th className="p-3 text-right">Total Invoiced Value</th>
                  <th className="p-3 text-center">Clean Matches</th>
                  <th className="p-3 text-center">Issues</th>
                  <th className="p-3 text-right">Clean Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/20 font-medium">
                {suppliersList.map((sup, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-purple-900/20 transition-colors">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">{sup.name}</td>
                    <td className="p-3 text-center font-mono">{sup.totalInvoices}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      ${sup.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                      {sup.cleanCount}
                    </td>
                    <td className="p-3 text-center font-mono text-amber-600 dark:text-amber-400 font-bold">
                      {sup.issueCount}
                    </td>
                    <td className="p-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                        sup.cleanRate === 100 
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : sup.cleanRate >= 50
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {sup.cleanRate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
