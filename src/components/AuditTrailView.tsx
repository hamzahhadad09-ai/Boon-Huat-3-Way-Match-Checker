import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Calendar, 
  Download, 
  FilePlus, 
  FileText, 
  Edit, 
  CheckCircle2, 
  RotateCcw,
  Package, 
  Wrench, 
  ClipboardList, 
  LogIn, 
  LogOut, 
  ShieldCheck, 
  Settings, 
  User, 
  UserCheck,
  Clock, 
  ArrowUpDown, 
  Lock,
  Eye,
  X,
  Info,
  Check,
  FileCheck,
  ShieldAlert,
  Trash2,
  FileSpreadsheet
} from 'lucide-react';
import { AuditLogEntry, AuditActionType } from '../types';
import { exportToExcel } from '../excelExporter';
import { cn } from '../utils';

interface AuditTrailViewProps {
  logs: AuditLogEntry[];
  currentUser?: string;
}

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({
  logs,
  currentUser = 'Boonhuat Admin'
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActionType, setSelectedActionType] = useState<string>('all');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today' | '7days' | '30days'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  // Helper for action type icon & styling
  const getActionTypeConfig = (type: AuditActionType) => {
    switch (type) {
      case 'invoice_added':
        return {
          label: 'Invoice Added',
          icon: FilePlus,
          badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800/60',
          iconColor: 'text-emerald-700 dark:text-emerald-400'
        };
      case 'invoice_edited':
        return {
          label: 'Invoice Edited',
          icon: Edit,
          badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800/60',
          iconColor: 'text-amber-700 dark:text-amber-400'
        };
      case 'invoice_deleted':
        return {
          label: 'Invoice Deleted',
          icon: Trash2,
          badgeBg: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800/60',
          iconColor: 'text-rose-700 dark:text-rose-400'
        };
      case 'payment_completed':
        return {
          label: 'Payment Completed',
          icon: CheckCircle2,
          badgeBg: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/80 dark:text-sky-300 dark:border-sky-800/60',
          iconColor: 'text-sky-700 dark:text-sky-400'
        };
      case 'invoice_reversed':
        return {
          label: 'Invoice Reversed',
          icon: RotateCcw,
          badgeBg: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800/60',
          iconColor: 'text-rose-700 dark:text-rose-400'
        };
      case 'grn_scanned':
        return {
          label: 'GRN Scanned',
          icon: Package,
          badgeBg: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800/60',
          iconColor: 'text-blue-700 dark:text-blue-400'
        };
      case 'grn_corrected':
        return {
          label: 'GRN Corrected',
          icon: Wrench,
          badgeBg: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800/60',
          iconColor: 'text-orange-700 dark:text-orange-400'
        };
      case 'po_updated':
        return {
          label: 'PO Updated',
          icon: ClipboardList,
          badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-300 dark:border-indigo-800/60',
          iconColor: 'text-indigo-700 dark:text-indigo-400'
        };
      case 'login':
        return {
          label: 'Login Event',
          icon: LogIn,
          badgeBg: 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-800/60',
          iconColor: 'text-teal-700 dark:text-teal-400'
        };
      case 'logout':
        return {
          label: 'Logout Event',
          icon: LogOut,
          badgeBg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
          iconColor: 'text-slate-600 dark:text-slate-400'
        };
      case 'human_override':
        return {
          label: 'Human Override',
          icon: ShieldCheck,
          badgeBg: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-800/60',
          iconColor: 'text-purple-700 dark:text-purple-400'
        };
      case 'settings_updated':
        return {
          label: 'Settings Updated',
          icon: Settings,
          badgeBg: 'bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/80 dark:text-violet-300 dark:border-violet-800/60',
          iconColor: 'text-violet-700 dark:text-violet-400'
        };
      default:
        return {
          label: 'System Action',
          icon: History,
          badgeBg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
          iconColor: 'text-slate-600 dark:text-slate-400'
        };
    }
  };

  // Helper to extract reference number from details or description
  const getReferenceNumber = (log: AuditLogEntry) => {
    if (log.details?.invoiceNumber) return log.details.invoiceNumber;
    if (log.details?.grnNumber) return log.details.grnNumber;
    if (log.details?.poNumber) return log.details.poNumber;
    
    // Try regex extraction from description
    const invMatch = log.description.match(/(?:Invoice|#)\s*([A-Z0-9-]{4,20})/i);
    if (invMatch) return invMatch[1];
    
    const grnMatch = log.description.match(/GRN-?\d+/i);
    if (grnMatch) return grnMatch[0];

    return '—';
  };

  // Filter and sort logs
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesDesc = log.description.toLowerCase().includes(q);
        const matchesUser = (log.user || '').toLowerCase().includes(q);
        const matchesAddedBy = (log.addedBy || '').toLowerCase().includes(q);
        const matchesLastMod = (log.lastModifiedBy || '').toLowerCase().includes(q);
        const matchesType = log.actionType.toLowerCase().includes(q);
        const refNum = getReferenceNumber(log).toLowerCase();
        const matchesRef = refNum.includes(q);

        if (!matchesDesc && !matchesUser && !matchesAddedBy && !matchesLastMod && !matchesType && !matchesRef) {
          return false;
        }
      }

      // Action type filter
      if (selectedActionType !== 'all' && log.actionType !== selectedActionType) {
        return false;
      }

      // Date range filter
      if (dateRangeFilter !== 'all') {
        const logDate = new Date(log.timestamp).getTime();
        const now = Date.now();
        if (dateRangeFilter === 'today') {
          const startOfToday = new Date().setHours(0, 0, 0, 0);
          if (logDate < startOfToday) return false;
        } else if (dateRangeFilter === '7days') {
          const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
          if (logDate < sevenDaysAgo) return false;
        } else if (dateRangeFilter === '30days') {
          const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
          if (logDate < thirtyDaysAgo) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [logs, searchQuery, selectedActionType, dateRangeFilter, sortOrder]);

  // Export audit logs as Excel (.xlsx) workbook
  const exportAuditTrailExcel = () => {
    if (filteredLogs.length === 0) return;

    const data = filteredLogs.map(log => ({
      timestamp: new Date(log.timestamp).toLocaleString(),
      actionType: getActionTypeConfig(log.actionType).label,
      referenceNumber: getReferenceNumber(log),
      addedBy: log.addedBy || log.user || currentUser,
      lastModifiedBy: log.lastModifiedBy || 'N/A',
      lastModifiedAt: log.lastModifiedAt ? new Date(log.lastModifiedAt).toLocaleString() : 'N/A',
      description: log.description,
      details: log.details ? JSON.stringify(log.details) : ''
    }));

    exportToExcel({
      filename: 'Boon_Huat_Audit_Trail_Export.xlsx',
      sheetName: 'Audit Trail',
      data,
      columns: [
        { header: 'Timestamp', key: 'timestamp' },
        { header: 'Action Type', key: 'actionType' },
        { header: 'Reference #', key: 'referenceNumber' },
        { header: 'Added By', key: 'addedBy' },
        { header: 'Last Modified By', key: 'lastModifiedBy' },
        { header: 'Last Modified Timestamp', key: 'lastModifiedAt' },
        { header: 'Description', key: 'description' },
        { header: 'Payload Details', key: 'details' }
      ],
      statusKey: 'actionType'
    });
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return {
        dateStr: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        timeStr: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        relativeStr: getRelativeTime(date)
      };
    } catch (e) {
      return { dateStr: isoString, timeStr: '', relativeStr: '' };
    }
  };

  function getRelativeTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }

  // Count action summary stats
  const stats = useMemo(() => {
    const counts = {
      invoices: 0,
      payments: 0,
      grn: 0,
      overrides: 0,
      system: 0
    };

    logs.forEach(l => {
      if (l.actionType === 'invoice_added' || l.actionType === 'invoice_edited') counts.invoices++;
      if (l.actionType === 'payment_completed' || l.actionType === 'invoice_reversed') counts.payments++;
      if (l.actionType === 'grn_scanned' || l.actionType === 'grn_corrected' || l.actionType === 'po_updated') counts.grn++;
      if (l.actionType === 'human_override') counts.overrides++;
      if (l.actionType === 'login' || l.actionType === 'logout' || l.actionType === 'settings_updated') counts.system++;
    });

    return counts;
  }, [logs]);

  const copyPayloadJSON = (details: any) => {
    navigator.clipboard.writeText(JSON.stringify(details, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto p-6 md:p-8 space-y-6 bg-slate-50 dark:bg-[#0D0D17] text-slate-800 dark:text-slate-100">
      {/* Read-Only Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-purple-900/30 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-black text-slate-900 dark:text-purple-300 tracking-tight flex items-center gap-2">
              <History className="w-6 h-6 text-amber-700 dark:text-purple-400" />
              Accounts Payable Audit Trail
            </h2>

            {/* Read-only Lock Indicator */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100/90 text-amber-900 border border-amber-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-800/80 shadow-2xs">
              <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-purple-400 shrink-0" />
              <span>Read-only historical record</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-3xl">
            Immutable compliance ledger of all accounts payable activity. Every entry represents a static, timestamped record of events (invoice additions, payment completions, reversals, GRN corrections, human overrides). Recorded logs cannot be modified, deleted, or cleared.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
          <button
            onClick={exportAuditTrailExcel}
            disabled={filteredLogs.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:text-white disabled:opacity-50 rounded-xl font-bold text-xs transition-all shadow-md shadow-yellow-500/20 dark:shadow-purple-900/20 cursor-pointer active:scale-[0.98]"
            title="Export immutable audit log snapshot as Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export as Excel</span>
          </button>
        </div>
      </div>

      {/* Action Stats Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 bg-white dark:bg-[#18162A] rounded-xl border border-slate-200 dark:border-purple-900/30 shadow-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-purple-400 block">Total Records</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{logs.length}</span>
        </div>

        <div className="p-4 bg-white dark:bg-[#18162A] rounded-xl border border-slate-200 dark:border-purple-900/30 shadow-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">Invoice Events</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{stats.invoices}</span>
        </div>

        <div className="p-4 bg-white dark:bg-[#18162A] rounded-xl border border-sky-200 dark:border-sky-900/40 shadow-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400 block">Payment Actions</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{stats.payments}</span>
        </div>

        <div className="p-4 bg-white dark:bg-[#18162A] rounded-xl border border-blue-200 dark:border-blue-900/40 shadow-xs">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400 block">GRN & PO Events</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{stats.grn}</span>
        </div>

        <div className="p-4 bg-white dark:bg-[#18162A] rounded-xl border border-purple-200 dark:border-purple-900/40 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-400 block">Human Overrides</span>
          <span className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1 block">{stats.overrides}</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-[#18162A] p-4 rounded-2xl border border-slate-200 dark:border-purple-900/30 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by description, invoice #, supplier, user, added by, or modified by..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-[#131224] border border-slate-200 dark:border-purple-900/40 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Action Type Filter Dropdown */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedActionType}
              onChange={(e) => setSelectedActionType(e.target.value)}
              className="bg-slate-50 dark:bg-[#131224] border border-slate-200 dark:border-purple-900/40 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              <option value="all">All Event Types</option>
              <option value="invoice_added">Invoice Added</option>
              <option value="invoice_edited">Invoice Edited</option>
              <option value="invoice_deleted">Invoice Deleted</option>
              <option value="payment_completed">Payment Completed</option>
              <option value="invoice_reversed">Invoice Reversed</option>
              <option value="grn_scanned">GRN Scanned / Uploaded</option>
              <option value="grn_corrected">GRN Corrected</option>
              <option value="po_updated">PO Batch Updated</option>
              <option value="human_override">Human Override Recorded</option>
              <option value="login">Login Events</option>
              <option value="logout">Logout Events</option>
              <option value="settings_updated">Settings Changed</option>
            </select>
          </div>

          {/* Date Range Dropdown */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value as any)}
              className="bg-slate-50 dark:bg-[#131224] border border-slate-200 dark:border-purple-900/40 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today Only</option>
              <option value="7days">Past 7 Days</option>
              <option value="30days">Past 30 Days</option>
            </select>
          </div>

          {/* Sort Order Toggle */}
          <button
            onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-[#131224] border border-slate-200 dark:border-purple-900/40 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-purple-900/20 cursor-pointer transition-colors shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-700 dark:text-purple-400" />
            <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>

        {/* Results Info Bar */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 font-medium border-t border-slate-100 dark:border-purple-900/20">
          <span>
            Showing <strong className="text-slate-900 dark:text-white font-bold">{filteredLogs.length}</strong> of <strong className="text-slate-900 dark:text-white font-bold">{logs.length}</strong> recorded immutable audit events
          </span>
          {(searchQuery || selectedActionType !== 'all' || dateRangeFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedActionType('all');
                setDateRangeFilter('all');
              }}
              className="text-amber-800 dark:text-purple-400 hover:underline font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Read-Only Table View */}
      <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 overflow-hidden shadow-xs">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-purple-950/50 text-amber-800 dark:text-purple-400 mx-auto flex items-center justify-center">
              <History className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No audit records match your filter</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try resetting search queries or adjusting date range filters to view past action logs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-purple-900/40 bg-slate-50/80 dark:bg-[#131224] text-[11px] font-extrabold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Event Type</th>
                  <th className="px-5 py-3.5">Ref #</th>
                  <th className="px-5 py-3.5">Event Summary</th>
                  <th className="px-5 py-3.5">Added By</th>
                  <th className="px-5 py-3.5">Last Modified By</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/20 text-xs font-medium text-slate-700 dark:text-slate-300">
                {filteredLogs.map((log) => {
                  const cfg = getActionTypeConfig(log.actionType);
                  const Icon = cfg.icon;
                  const { dateStr, timeStr, relativeStr } = formatTimestamp(log.timestamp);
                  const refNum = getReferenceNumber(log);
                  const addedByUser = log.addedBy || log.user || currentUser;
                  const lastModUser = log.lastModifiedBy;
                  const lastModTime = log.lastModifiedAt ? formatTimestamp(log.lastModifiedAt) : null;

                  return (
                    <tr 
                      key={log.id} 
                      className="hover:bg-slate-50/80 dark:hover:bg-purple-900/15 transition-colors"
                    >
                      {/* Timestamp */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                          {timeStr}
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5">
                          <span>{dateStr}</span>
                          <span>•</span>
                          <span className="font-mono">{relativeStr}</span>
                        </div>
                      </td>

                      {/* Event Type Badge */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-wider border",
                          cfg.badgeBg
                        )}>
                          <Icon className={cn("w-3.5 h-3.5", cfg.iconColor)} />
                          <span>{cfg.label}</span>
                        </span>
                      </td>

                      {/* Reference # */}
                      <td className="px-5 py-4 whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                        {refNum !== '—' ? (
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-[11px]">
                            {refNum}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">—</span>
                        )}
                      </td>

                      {/* Event Summary / Description */}
                      <td className="px-5 py-4 max-w-md">
                        <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-relaxed break-words">
                          {log.description}
                        </p>
                      </td>

                      {/* Added By Column */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/70 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/80">
                          <User className="w-3.5 h-3.5 text-amber-600 dark:text-purple-400 shrink-0" />
                          <span>{addedByUser}</span>
                        </div>
                      </td>

                      {/* Last Modified By Column */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        {lastModUser ? (
                          <div>
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800/60">
                              <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              <span>{lastModUser}</span>
                            </div>
                            {lastModTime && (
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                {lastModTime.dateStr}, {lastModTime.timeStr}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 font-mono text-[11px]">—</span>
                        )}
                      </td>

                      {/* Details Modal Trigger */}
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 dark:bg-slate-800 dark:hover:bg-purple-900/40 dark:text-slate-300 dark:hover:text-purple-300 rounded-lg text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-700 dark:text-purple-400" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Read-Only Record Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#18162A] border border-slate-200 dark:border-purple-900/40 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 bg-slate-50 dark:bg-[#131224] border-b border-slate-200 dark:border-purple-900/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-purple-950/60 border border-amber-300 dark:border-purple-800/60 flex items-center justify-center text-amber-700 dark:text-purple-400">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Audit Record Details
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Immutable Log ID: {selectedLog.id}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Event Badge & Lock Tag */}
              <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {(() => {
                    const cfg = getActionTypeConfig(selectedLog.actionType);
                    const Icon = cfg.icon;
                    return (
                      <span className={cn("px-2.5 py-1 rounded-md text-xs font-extrabold uppercase tracking-wider border flex items-center gap-1.5", cfg.badgeBg)}>
                        <Icon className={cn("w-3.5 h-3.5", cfg.iconColor)} />
                        {cfg.label}
                      </span>
                    );
                  })()}
                </div>

                <span className="text-[11px] font-bold text-amber-800 dark:text-purple-300 bg-amber-100/80 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-purple-800/60 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Read-Only Record
                </span>
              </div>

              {/* Event Description */}
              <div>
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                  Event Description
                </label>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 p-3 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                  {selectedLog.description}
                </p>
              </div>

              {/* People & Timestamps Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">Added By</span>
                  <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-600 dark:text-purple-400" />
                    <span>{selectedLog.addedBy || selectedLog.user || currentUser}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 block mt-1">
                    Log Time: {new Date(selectedLog.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">Last Modified By</span>
                  {selectedLog.lastModifiedBy ? (
                    <>
                      <div className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>{selectedLog.lastModifiedBy}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 block mt-1">
                        Modified: {selectedLog.lastModifiedAt ? new Date(selectedLog.lastModifiedAt).toLocaleString() : 'Recorded'}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400 italic text-xs">Unmodified since initial logging</span>
                  )}
                </div>
              </div>

              {/* JSON Payload Box */}
              {selectedLog.details && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <Info className="w-3 h-3 text-amber-500" /> Record Payload Data
                    </label>

                    <button
                      onClick={() => copyPayloadJSON(selectedLog.details)}
                      className="text-[10px] font-bold text-amber-800 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPayload ? <Check className="w-3 h-3 text-emerald-500" /> : <FileText className="w-3 h-3" />}
                      <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
                    </button>
                  </div>

                  <div className="p-3 bg-slate-950 text-amber-300 dark:text-purple-300 rounded-xl font-mono text-[11px] border border-slate-800 overflow-x-auto max-h-40">
                    <pre className="whitespace-pre-wrap leading-relaxed text-slate-300">
                      {JSON.stringify(selectedLog.details, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-[#131224] border-t border-slate-200 dark:border-purple-900/30 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
