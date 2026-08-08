import { useState, type ChangeEvent, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Trash2, Sun, Moon, Copy, Check, Plus, Download, Clock, ArrowDownUp, ChevronRight, AlertCircle, FileCheck2, History, CheckCircle2, AlertTriangle, GripVertical, ChevronDown, ArrowRight, Eye, EyeOff, LogOut, User, Lock, Send, FileSpreadsheet } from 'lucide-react';
import { 
  PurchaseOrder, 
  GoodsReceivedNote, 
  InvoiceData, 
  MatchResult, 
  HistoryItem,
  AuditLogEntry,
  AuditActionType,
  UserProfile
} from './types';

export const USER_ACCOUNTS: Record<string, UserProfile> = {
  madamlim: {
    username: 'madamlim',
    name: 'Madam Lim',
    role: 'AP Staff',
    avatarText: 'ML',
  },
  boonhuat: {
    username: 'boonhuat',
    name: 'Boon Huat',
    role: 'Business Owner',
    avatarText: 'BH',
  },
  admin: {
    username: 'admin',
    name: 'Admin',
    role: 'AP Administrator',
    avatarText: 'AD',
  },
};

export function getUserProfile(rawUsername: string): UserProfile {
  const u = rawUsername.trim().toLowerCase();
  if (USER_ACCOUNTS[u]) {
    return USER_ACCOUNTS[u];
  }
  if (u.includes('lim')) {
    return USER_ACCOUNTS['madamlim'];
  }
  if (u.includes('boon')) {
    return USER_ACCOUNTS['boonhuat'];
  }
  if (u.includes('admin')) {
    return USER_ACCOUNTS['admin'];
  }
  const formattedName = rawUsername.trim() ? (rawUsername.trim().charAt(0).toUpperCase() + rawUsername.trim().slice(1)) : 'AP User';
  return {
    username: u || 'user',
    name: formattedName,
    role: 'AP Staff',
    avatarText: formattedName.slice(0, 2).toUpperCase()
  };
}
import { 
  cn, 
  getStatusColorBadge, 
  getStatusLabel, 
  performThreeWayMatch,
  getStatusHeaderClass,
  getStatusIconBgClass,
  getStatusTitleClass,
  getStatusSubtitleClass,
  getStatusMetaClass,
  getStatusMetaTitleClass
} from './utils';
import { parsePoCsvContent, parseGrnCsvContent, parsePoFile, parseGrnFile } from './csvParser';
import { exportToExcel } from './excelExporter';

import { UploadArea } from './components/UploadArea';
import { HistoryDetailView } from './components/HistoryDetailView';
import { Chatbot } from './components/Chatbot';
import { LoginPage } from './components/LoginPage';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { FinancialReportsView } from './components/FinancialReportsView';
import { SettingsView } from './components/SettingsView';
import { AuditTrailView } from './components/AuditTrailView';
import { BatchUploadModal } from './components/BatchUploadModal';

export default function App() {
  const [pos, setPos] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem('boon_huat_pos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  const [grns, setGrns] = useState<GoodsReceivedNote[]>(() => {
    const saved = localStorage.getItem('boon_huat_grns');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  
  const [posLoaded, setPosLoaded] = useState(() => {
    return !!localStorage.getItem('boon_huat_pos');
  });
  const [grnsLoaded, setGrnsLoaded] = useState(() => {
    return !!localStorage.getItem('boon_huat_grns');
  });
  
  const [invoiceInput, setInvoiceInput] = useState(() => {
    return localStorage.getItem('boon_huat_invoice_input') || '';
  });
  const [currentResult, setCurrentResult] = useState<MatchResult | null>(() => {
    const saved = localStorage.getItem('boon_huat_current_result');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });
  const [currentInvoice, setCurrentInvoice] = useState<InvoiceData | null>(() => {
    const saved = localStorage.getItem('boon_huat_current_invoice');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    return null;
  });
  
  useEffect(() => {
    localStorage.setItem('boon_huat_invoice_input', invoiceInput);
  }, [invoiceInput]);

  useEffect(() => {
    if (currentResult) {
      localStorage.setItem('boon_huat_current_result', JSON.stringify(currentResult));
    } else {
      localStorage.removeItem('boon_huat_current_result');
    }
  }, [currentResult]);

  useEffect(() => {
    if (currentInvoice) {
      localStorage.setItem('boon_huat_current_invoice', JSON.stringify(currentInvoice));
    } else {
      localStorage.removeItem('boon_huat_current_invoice');
    }
  }, [currentInvoice]);
  
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('boon_huat_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [isOverriding, setIsOverriding] = useState(() => {
    return localStorage.getItem('boon_huat_is_overriding') === 'true';
  });
  const [overrideDecision, setOverrideDecision] = useState(() => {
    return localStorage.getItem('boon_huat_override_decision') || 'Approve for Payment';
  });
  const [overrideReason, setOverrideReason] = useState(() => {
    return localStorage.getItem('boon_huat_override_reason') || '';
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_is_overriding', isOverriding.toString());
  }, [isOverriding]);

  useEffect(() => {
    localStorage.setItem('boon_huat_override_decision', overrideDecision);
  }, [overrideDecision]);

  useEffect(() => {
    localStorage.setItem('boon_huat_override_reason', overrideReason);
  }, [overrideReason]);

  const readerOverrideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOverriding && readerOverrideRef.current) {
      setTimeout(() => {
        readerOverrideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [isOverriding]);

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('boon_huat_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
    {
      id: 'log-101',
      timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
      actionType: 'invoice_added',
      user: 'Tan Ah Kow (Data Entry)',
      addedBy: 'Tan Ah Kow (Data Entry)',
      description: 'Processed Invoice #BH-INV-2026-089 ($4,850.00) from Apex Hardware Supplies via 3-Way Match',
      details: { invoiceNumber: 'BH-INV-2026-089', supplier: 'Apex Hardware Supplies', status: 'clean_match', totalDue: 4850 }
    },
    {
      id: 'log-100',
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      actionType: 'human_override',
      user: 'Boonhuat Admin',
      addedBy: 'System (OCR Ingestion)',
      lastModifiedBy: 'Boonhuat Admin',
      lastModifiedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      description: 'Human decision recorded for Invoice #BH-INV-2026-088: "Approve for Payment" (Minor 0.2% price variance accepted)',
      details: { invoiceNumber: 'BH-INV-2026-088', supplier: 'Singa Steel Corp', decision: 'Approve for Payment', reason: 'Minor 0.2% price variance accepted' }
    },
    {
      id: 'log-99',
      timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      actionType: 'invoice_edited',
      user: 'Boonhuat Admin',
      addedBy: 'Tan Ah Kow (Data Entry)',
      lastModifiedBy: 'Boonhuat Admin',
      lastModifiedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      description: 'Invoice #BH-INV-2026-085 line item quantity corrected from 100 to 95 units ($9,500.00 total)',
      details: { invoiceNumber: 'BH-INV-2026-085', supplier: 'Master Fasteners SG', field: 'quantity', oldQty: 100, newQty: 95 }
    },
    {
      id: 'log-98',
      timestamp: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
      actionType: 'payment_completed',
      user: 'Finance Lead (System)',
      addedBy: 'Tan Ah Kow (Data Entry)',
      lastModifiedBy: 'Finance Lead (System)',
      lastModifiedAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
      description: 'Invoice #BH-INV-2026-082 ($12,400.00) marked complete and sent to Payment Tracker',
      details: { invoiceNumber: 'BH-INV-2026-082', supplier: 'Jurong Heavy Tools', amount: 12400 }
    },
    {
      id: 'log-97',
      timestamp: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
      actionType: 'grn_corrected',
      user: 'Boonhuat Admin',
      addedBy: 'Warehouse Ops (Lee K.H.)',
      lastModifiedBy: 'Boonhuat Admin',
      lastModifiedAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
      description: 'GRN #GRN-8802 condition notes manually corrected: "3 items scratched during transit - partial credit note requested"',
      details: { grnNumber: 'GRN-8802', field: 'condition', notes: '3 items scratched' }
    },
    {
      id: 'log-96',
      timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
      actionType: 'grn_scanned',
      user: 'Warehouse Ops (Lee K.H.)',
      addedBy: 'Warehouse Ops (Lee K.H.)',
      description: 'Scanned & loaded 12 Goods Received Notes from "grn_data_august.csv"',
      details: { count: 12, fileName: 'grn_data_august.csv' }
    },
    {
      id: 'log-95',
      timestamp: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
      actionType: 'po_updated',
      user: 'Procurement (S. Wong)',
      addedBy: 'Procurement (S. Wong)',
      description: 'Loaded Purchase Orders batch from "po_data_august.csv" (15 active POs)',
      details: { count: 15, fileName: 'po_data_august.csv' }
    },
    {
      id: 'log-94',
      timestamp: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
      actionType: 'login',
      user: 'Boonhuat Admin',
      addedBy: 'System Authentication',
      description: 'User "boonhuat" signed in to Accounts Payable session',
      details: { username: 'boonhuat', ip: '192.168.1.42' }
    }
  ];

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem('boon_huat_audit_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_AUDIT_LOGS;
      }
    }
    return INITIAL_AUDIT_LOGS;
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  const addAuditLog = (
    actionType: AuditActionType,
    description: string,
    details?: Record<string, any>,
    user = 'Boonhuat Admin',
    addedBy?: string,
    lastModifiedBy?: string
  ) => {
    const nowIso = new Date().toISOString();
    const newEntry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: nowIso,
      actionType,
      user,
      description,
      details,
      addedBy: addedBy || user || 'Boonhuat Admin',
      lastModifiedBy: lastModifiedBy || (['invoice_edited', 'grn_corrected', 'human_override'].includes(actionType) ? user : undefined),
      lastModifiedAt: (lastModifiedBy || ['invoice_edited', 'grn_corrected', 'human_override'].includes(actionType)) ? nowIso : undefined
    };
    setAuditLogs(prev => [newEntry, ...prev]);
  };

  const [currentTab, setCurrentTab] = useState<NavTab>(() => {
    const saved = localStorage.getItem('boon_huat_current_tab');
    if (saved === 'reader') return 'queue';
    if (saved && ['dashboard', 'queue', 'reports', 'history', 'audit_trail', 'settings'].includes(saved)) {
      return saved as NavTab;
    }
    return 'dashboard';
  });

  const [companyTitle, setCompanyTitle] = useState<string>(() => {
    return localStorage.getItem('boon_huat_company_title') || 'Boon Huat Hardware & Supplies Pte Ltd';
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_company_title', companyTitle);
  }, [companyTitle]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('boon_huat_sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_sidebar_collapsed', isSidebarCollapsed.toString());
  }, [isSidebarCollapsed]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    const savedUsername = localStorage.getItem('boon_huat_current_username');
    if (savedUsername) {
      return getUserProfile(savedUsername);
    }
    return USER_ACCOUNTS['admin'];
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_current_username', currentUser.username);
  }, [currentUser]);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const saved = localStorage.getItem('boon_huat_is_logged_in');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('boon_huat_is_logged_in', isLoggedIn.toString());
  }, [isLoggedIn]);

  const [hasEntered, setHasEntered] = useState<boolean>(() => {
    const saved = localStorage.getItem('boon_huat_is_logged_in');
    return saved !== null ? saved === 'true' : true;
  });
  
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const u = loginUsername.trim().toLowerCase();
    const p = loginPassword.trim();
    if (
      (u === 'madamlim' && p === 'madamlim123') ||
      (u === 'boonhuat' && p === 'boonhuat123') ||
      (u === 'admin' && p === 'admin123')
    ) {
      const profile = getUserProfile(u);
      setCurrentUser(profile);
      setIsLoggedIn(true);
      setHasEntered(true);
      setLoginError(false);
      addAuditLog('login', `User "${profile.name}" signed in to Accounts Payable session`, { username: profile.username }, profile.name);
    } else {
      setLoginError(true);
    }
  };

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    addAuditLog('logout', `User "${currentUser.name}" signed out of Accounts Payable session`, undefined, currentUser.name);
    setIsLoggedIn(false);
    setHasEntered(false);
    setShowLogoutConfirm(false);
  };

  const autofillDemoCredentials = () => {
    setLoginUsername('boonhuat');
    setLoginPassword('boonhuat123');
    setLoginError(false);
  };

  const [historySortOrder, setHistorySortOrder] = useState<'newest' | 'oldest' | 'custom'>(() => {
    return (localStorage.getItem('boon_huat_history_sort_order') as 'newest' | 'oldest' | 'custom') || 'newest';
  });
  const [historyFilter, setHistoryFilter] = useState<'all' | 'clear' | 'issues'>('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearHistoryPassword, setClearHistoryPassword] = useState('');
  const [clearHistoryPasswordError, setClearHistoryPasswordError] = useState('');
  const [downloaded, setDownloaded] = useState(false);
  const [sendingToTracker, setSendingToTracker] = useState(false);
  const [sendingBatchToTracker, setSendingBatchToTracker] = useState(false);
  const [batchTrackerError, setBatchTrackerError] = useState(false);
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
  const [draggedHistoryId, setDraggedHistoryId] = useState<string | null>(null);
  const [dragOverHistoryId, setDragOverHistoryId] = useState<string | null>(null);
  const isDraggingRef = useRef(false);

  const formatInvoiceForTracker = (item: HistoryItem) => ({
    supplierName: item.invoiceData.supplierName || '',
    invoiceNumber: item.invoiceData.invoiceNumber || '',
    poReference: item.invoiceData.poReference || '',
    invoiceDate: item.invoiceData.invoiceDate || '',
    dueDate: item.invoiceData.dueDate || '',
    totalDue: item.invoiceData.totalDue || 0,
    matchStatus: item.status,
    autoApprove: item.result?.autoApprove ?? (item.status === 'clean_match'),
    explanation: item.result?.explanation || '',
    recommendedAction: item.result?.recommendedAction || '',
    financialImpact: item.result?.financialImpact || 0,
    humanOverride: item.result?.humanOverride || false,
    overrideDecision: item.result?.overrideDecision || null,
    overrideReason: item.result?.overrideReason || null,
  });

  const sendSelectedToTracker = () => {
    const selectedItems = history.filter(h => selectedHistoryIds.includes(h.id));
    if (selectedItems.length === 0) return;
    
    const formattedList = selectedItems.map(formatInvoiceForTracker);
    const jsonString = JSON.stringify(formattedList);
    const encodedData = btoa(jsonString);
    
    window.open(`https://bh-paymenttracking.ai.studio?invoiceDataBatch=${encodedData}`, '_blank');
    addAuditLog('payment_completed', `Sent batch of ${selectedItems.length} selected clear invoice(s) to Payment Tracker`, { count: selectedItems.length, invoiceNumbers: selectedItems.map(i => i.invoiceNumber) });
    setSelectedHistoryIds([]);
  };

  const handleSendBatchToPaymentTracker = () => {
    const clearInvoices = history.filter(h => h.status === 'clean_match');
    if (clearInvoices.length === 0) return;
    
    const formattedList = clearInvoices.map(formatInvoiceForTracker);
    const jsonString = JSON.stringify(formattedList);
    const encodedData = btoa(jsonString);
    
    if (encodedData.length >= 6000) {
      setBatchTrackerError(true);
      setTimeout(() => setBatchTrackerError(false), 5000);
      return;
    }
    
    setSendingBatchToTracker(true);
    setTimeout(() => setSendingBatchToTracker(false), 3000);
    
    window.open(`https://bh-paymenttracking.ai.studio?invoiceDataBatch=${encodedData}`, '_blank');
    addAuditLog('payment_completed', `Sent batch of all ${clearInvoices.length} clear invoice(s) to Payment Tracker`, { count: clearInvoices.length });
  };

  const sendInvoiceToTracker = (invoiceData: any, result: any) => {
    const fullResult = {
      supplierName: invoiceData.supplierName,
      invoiceNumber: invoiceData.invoiceNumber,
      poReference: invoiceData.poReference,
      invoiceDate: invoiceData.invoiceDate,
      dueDate: invoiceData.dueDate,
      totalDue: invoiceData.totalDue,
      matchStatus: result.status,
      autoApprove: result.autoApprove,
      explanation: result.explanation,
      recommendedAction: result.recommendedAction,
      financialImpact: result.financialImpact,
      humanOverride: result.humanOverride || false,
      overrideDecision: result.overrideDecision || null,
      overrideReason: result.overrideReason || null,
    };
    
    const jsonString = JSON.stringify(fullResult);
    const encodedData = btoa(jsonString);
    
    setSendingToTracker(true);
    setTimeout(() => setSendingToTracker(false), 3000);
    
    window.open(`https://bh-paymenttracking.ai.studio?invoiceData=${encodedData}`, '_blank');
    addAuditLog('payment_completed', `Invoice #${invoiceData.invoiceNumber || 'N/A'} ($${(invoiceData.totalDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}) sent to Payment Tracker and marked complete`, { invoiceNumber: invoiceData.invoiceNumber, amount: invoiceData.totalDue });
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    isDraggingRef.current = true;
    setDraggedHistoryId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverHistoryId !== id) {
      setDragOverHistoryId(id);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedHistoryId || draggedHistoryId === targetId) {
      setDraggedHistoryId(null);
      setDragOverHistoryId(null);
      return;
    }

    setHistory(prevHistory => {
      const fromIndex = prevHistory.findIndex(h => h.id === draggedHistoryId);
      const toIndex = prevHistory.findIndex(h => h.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prevHistory;

      const updated = [...prevHistory];
      const [movedItem] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, movedItem);
      return updated;
    });

    setHistorySortOrder('custom');
    setDraggedHistoryId(null);
    setDragOverHistoryId(null);
  };

  const handleDragEnd = () => {
    setDraggedHistoryId(null);
    setDragOverHistoryId(null);
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 100);
  };

  useEffect(() => {
    localStorage.setItem('boon_huat_current_tab', currentTab);
  }, [currentTab]);

  useEffect(() => {
    localStorage.setItem('boon_huat_history_sort_order', historySortOrder);
  }, [historySortOrder]);

  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('boon_huat_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('boon_huat_pos', JSON.stringify(pos));
  }, [pos]);

  useEffect(() => {
    localStorage.setItem('boon_huat_grns', JSON.stringify(grns));
  }, [grns]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('boon_huat_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('boon_huat_theme', 'light');
    }
  }, [darkMode]);

  const readFileAsText = (file: File): Promise<string> => {
    if (file.text) return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const [refDataError, setRefDataError] = useState<string | null>(null);

  const handlePoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRefDataError(null);
    
    try {
      const parsed = await parsePoFile(file);
      setPos(parsed);
      setPosLoaded(true);
      addAuditLog('po_updated', `Loaded Purchase Orders batch from "${file.name}" (${parsed.length} active POs)`, { count: parsed.length, fileName: file.name }, currentUser.name);
    } catch (err: any) {
      console.error("Error reading PO file:", err);
      setRefDataError(err.message || 'Failed to parse Purchase Order file.');
    }
  };

  const handleGrnUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRefDataError(null);
    
    try {
      const parsed = await parseGrnFile(file);
      setGrns(parsed);
      setGrnsLoaded(true);
      addAuditLog('grn_scanned', `Scanned and loaded ${parsed.length} Goods Received Notes (GRN) from "${file.name}"`, { count: parsed.length, fileName: file.name }, currentUser.name);
    } catch (err: any) {
      console.error("Error reading GRN file:", err);
      setRefDataError(err.message || 'Failed to parse Goods Received Note file.');
    }
  };

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [extractionError, setExtractionError] = useState<{ message: string; files: File[] } | null>(null);

  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState<boolean>(false);

  const handleUpload = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setBatchFiles(files);
    setIsBatchModalOpen(true);
  };

  const handleBatchComplete = (successfulInvoices: InvoiceData[]) => {
    if (!successfulInvoices || successfulInvoices.length === 0) return;

    let accumHistory = [...history];
    let lastInvoice: InvoiceData | null = null;
    let lastResult: MatchResult | null = null;

    // Phase 2: Local 3-Way Matching & Duplicate Detection Pass
    for (const invData of successfulInvoices) {
      const result = performThreeWayMatch(invData, pos, grns, accumHistory);
      lastInvoice = invData;
      lastResult = result;

      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        invoiceNumber: invData.invoiceNumber || 'Unknown',
        poReference: invData.poReference || 'Unknown',
        totalAmount: invData.totalDue || 0,
        supplier: invData.supplierName || 'Unknown',
        status: result.status,
        timestamp: new Date().toISOString(),
        result: result,
        invoiceData: invData
      };

      accumHistory = [newHistoryItem, ...accumHistory];

      addAuditLog(
        'invoice_added',
        `Processed Invoice #${invData.invoiceNumber || 'N/A'} ($${(invData.totalDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}) from ${invData.supplierName || 'Unknown Supplier'} - Status: ${result.status.replace(/_/g, ' ')}`,
        { invoiceNumber: invData.invoiceNumber, supplier: invData.supplierName, totalAmount: invData.totalDue, status: result.status }
      );
    }

    setHistory(accumHistory);

    if (lastInvoice && lastResult) {
      setInvoiceInput(JSON.stringify(lastInvoice, null, 2));
      setCurrentInvoice(lastInvoice);
      setCurrentResult(lastResult);
      setIsOverriding(false);
      setOverrideDecision('Approve for Payment');
      setOverrideReason('');
    }
  };

  const handleCheck = (inputOverride?: string, customHistory?: HistoryItem[]): HistoryItem[] => {
    const inputToUse = typeof inputOverride === 'string' ? inputOverride : invoiceInput;
    const historyToUse = customHistory || history;
    
    let parsedInvoice: InvoiceData;
    try {
      parsedInvoice = JSON.parse(inputToUse);
    } catch (e) {
      setCurrentResult({
        status: 'invalid_json',
        explanation: 'The pasted text is not valid JSON. Please copy exactly from the extraction tool.',
        recommendedAction: 'Check the text and try again.',
        autoApprove: false,
      });
      setCurrentInvoice(null);
      return historyToUse;
    }

    const result = performThreeWayMatch(parsedInvoice, pos, grns, historyToUse);
    setCurrentResult(result);
    setCurrentInvoice(parsedInvoice);
    setIsOverriding(false);
    setOverrideDecision('Approve for Payment');
    setOverrideReason('');
    
    const newHistoryItem: HistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      invoiceNumber: parsedInvoice.invoiceNumber || 'Unknown',
      poReference: parsedInvoice.poReference || 'Unknown',
      totalAmount: parsedInvoice.totalDue || 0,
      supplier: parsedInvoice.supplierName || 'Unknown',
      status: result.status,
      timestamp: new Date().toISOString(),
      result: result,
      invoiceData: parsedInvoice
    };
    
    const updatedHistory = [newHistoryItem, ...historyToUse];
    setHistory(updatedHistory);

    addAuditLog(
      'invoice_added',
      `Processed Invoice #${parsedInvoice.invoiceNumber || 'N/A'} ($${(parsedInvoice.totalDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}) from ${parsedInvoice.supplierName || 'Unknown Supplier'} - Status: ${result.status.replace(/_/g, ' ')}`,
      { invoiceNumber: parsedInvoice.invoiceNumber, supplier: parsedInvoice.supplierName, totalAmount: parsedInvoice.totalDue, status: result.status }
    );

    return updatedHistory;
  };

  const handleApprove = () => {
    // In a real app, this would trigger an API call.
    // For this prototype, we'll just clear the current result to move on.
    setInvoiceInput('');
    setCurrentResult(null);
    setCurrentInvoice(null);
    setIsOverriding(false);
    setOverrideDecision('Approve for Payment');
    setOverrideReason('');
  };

  const handleOverrideSubmit = () => {
    if (!currentResult || !overrideReason.trim()) return;

    const updatedResult = {
      ...currentResult,
      humanOverride: true,
      overrideDecision,
      overrideReason: overrideReason.trim()
    };

    setCurrentResult(updatedResult);
    setIsOverriding(false);

    setHistory(prev => prev.map(item => {
      if (item.invoiceNumber === currentInvoice?.invoiceNumber && item.supplier === currentInvoice?.supplierName) {
        return { ...item, result: updatedResult };
      }
      return item;
    }));

    addAuditLog(
      'human_override',
      `Recorded human override for Invoice #${currentInvoice?.invoiceNumber || 'N/A'}: "${overrideDecision}" — "${overrideReason.trim()}"`,
      { invoiceNumber: currentInvoice?.invoiceNumber, decision: overrideDecision, reason: overrideReason.trim() }
    );
  };

  const handleSaveHistoryOverride = (itemId: string, decision: string, reason: string) => {
    let targetInv = 'N/A';
    setHistory(prev => prev.map(item => {
      if (item.id === itemId) {
        targetInv = item.invoiceNumber || 'N/A';
        const updatedResult = {
          ...item.result,
          humanOverride: true,
          overrideDecision: decision,
          overrideReason: reason
        };
        if (currentInvoice && item.invoiceNumber === currentInvoice.invoiceNumber && item.supplier === currentInvoice.supplierName) {
          setCurrentResult(updatedResult);
        }
        return {
          ...item,
          result: updatedResult
        };
      }
      return item;
    }));

    addAuditLog(
      'human_override',
      `Updated human override decision for Invoice #${targetInv}: "${decision}" — "${reason}"`,
      { invoiceNumber: targetInv, decision, reason }
    );
  };

  const handleDownloadPaymentTracker = () => {
    if (!currentResult || !currentInvoice) return;
    
    const invNum = currentInvoice.invoiceNumber || 'invoice';
    const outputJSON = {
      invoiceNumber: currentInvoice.invoiceNumber,
      supplierName: currentInvoice.supplierName,
      poReference: currentInvoice.poReference,
      invoiceDate: currentInvoice.invoiceDate,
      dueDate: currentInvoice.dueDate,
      totalDue: currentInvoice.totalDue,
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

  const handleSendToPaymentTracker = () => {
    if (!currentResult || !currentInvoice) return;
    
    const fullResult = {
      supplierName: currentInvoice.supplierName,
      invoiceNumber: currentInvoice.invoiceNumber,
      poReference: currentInvoice.poReference,
      invoiceDate: currentInvoice.invoiceDate,
      dueDate: currentInvoice.dueDate,
      totalDue: currentInvoice.totalDue,
      matchStatus: currentResult.status,
      autoApprove: currentResult.autoApprove,
      explanation: currentResult.explanation,
      recommendedAction: currentResult.recommendedAction,
      financialImpact: currentResult.financialImpact,
      humanOverride: currentResult.humanOverride || false,
      overrideDecision: currentResult.overrideDecision || null,
      overrideReason: currentResult.overrideReason || null,
    };
    
    const jsonString = JSON.stringify(fullResult);
    const encodedData = btoa(jsonString);
    
    setSendingToTracker(true);
    setTimeout(() => setSendingToTracker(false), 3000);
    
    window.open(`https://bh-paymenttracking.ai.studio?invoiceData=${encodedData}`, '_blank');
  };

  const sendHistoryItemToTracker = (item: any) => {
    const fullResult = {
      supplierName: item.invoiceData.supplierName,
      invoiceNumber: item.invoiceData.invoiceNumber,
      poReference: item.invoiceData.poReference,
      invoiceDate: item.invoiceData.invoiceDate,
      dueDate: item.invoiceData.dueDate,
      totalDue: item.invoiceData.totalDue,
      matchStatus: item.status,
      autoApprove: item.result.autoApprove,
      explanation: item.result.explanation,
      recommendedAction: item.result.recommendedAction,
      financialImpact: item.result.financialImpact,
      humanOverride: item.result.humanOverride || false,
      overrideDecision: item.result.overrideDecision || null,
      overrideReason: item.result.overrideReason || null,
    };
    
    const jsonString = JSON.stringify(fullResult);
    const encodedData = btoa(jsonString);
    
    window.open(`https://bh-paymenttracking.ai.studio?invoiceData=${encodedData}`, '_blank');
  };

  const handleExportHistoryExcel = () => {
    if (history.length === 0) return;

    const data = history.map(item => ({
      invoiceNumber: item.invoiceData.invoiceNumber || '',
      supplierName: item.invoiceData.supplierName || '',
      poReference: item.invoiceData.poReference || '',
      invoiceDate: item.invoiceData.invoiceDate || '',
      dueDate: item.invoiceData.dueDate || '',
      totalDue: item.invoiceData.totalDue !== undefined ? `$${item.invoiceData.totalDue.toFixed(2)}` : '$0.00',
      matchStatusLabel: getStatusLabel(item.result.status),
      autoApprove: item.result.autoApprove ? 'Yes' : 'No',
      explanation: item.result.explanation || '',
      recommendedAction: item.result.recommendedAction || '',
      financialImpact: item.result.financialImpact ? `$${item.result.financialImpact.toFixed(2)}` : '$0.00',
      humanOverride: item.result.humanOverride ? 'Yes' : 'No',
      overrideDecision: item.result.overrideDecision || 'N/A',
      overrideReason: item.result.overrideReason || ''
    }));

    exportToExcel({
      filename: 'Boon_Huat_Match_History_Export.xlsx',
      sheetName: 'Match History',
      data,
      columns: [
        { header: 'Invoice Number', key: 'invoiceNumber' },
        { header: 'Supplier Name', key: 'supplierName' },
        { header: 'PO Reference', key: 'poReference' },
        { header: 'Invoice Date', key: 'invoiceDate' },
        { header: 'Due Date', key: 'dueDate' },
        { header: 'Total Due ($)', key: 'totalDue' },
        { header: 'Match Status', key: 'matchStatusLabel' },
        { header: 'Auto Approve', key: 'autoApprove' },
        { header: 'Explanation', key: 'explanation' },
        { header: 'Recommended Action', key: 'recommendedAction' },
        { header: 'Financial Impact ($)', key: 'financialImpact' },
        { header: 'Human Override', key: 'humanOverride' },
        { header: 'Override Decision', key: 'overrideDecision' },
        { header: 'Override Reason', key: 'overrideReason' }
      ],
      statusKey: 'matchStatusLabel'
    });
  };

  const formatHistoryItemJSON = (item: HistoryItem) => ({
    invoiceNumber: item.invoiceData.invoiceNumber,
    supplierName: item.invoiceData.supplierName,
    poReference: item.invoiceData.poReference,
    invoiceDate: item.invoiceData.invoiceDate,
    dueDate: item.invoiceData.dueDate,
    totalDue: item.invoiceData.totalDue,
    matchStatus: item.result.status,
    autoApprove: item.result.autoApprove,
    explanation: item.result.explanation,
    recommendedAction: item.result.recommendedAction,
    financialImpact: item.result.financialImpact || 0,
    additionalFlags: item.result.additionalFlags || [],
    ...(item.result.humanOverride && {
      humanOverride: item.result.humanOverride,
      overrideDecision: item.result.overrideDecision,
      overrideReason: item.result.overrideReason
    })
  });

  const handleDownloadAllClearInvoicesJSON = () => {
    const clearInvoices = history.filter(item => item.status === 'clean_match');
    if (clearInvoices.length === 0) return;

    const allClearData = clearInvoices.map(item => formatHistoryItemJSON(item));
    const jsonStr = JSON.stringify(allClearData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'all-clear-invoices-combined.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isFirstTransaction = (() => {
    if (!currentInvoice || !currentInvoice.supplierName) return false;
    const supplierPos = pos.filter(p => p.supplierName?.toString().toLowerCase() === currentInvoice.supplierName?.toString().toLowerCase());
    const uniquePoNumbers = new Set(supplierPos.map(p => p.poNumber));
    return uniquePoNumbers.size <= 1;
  })();

  const handleApplyChatbotEdit = (
    invoiceId: string,
    fieldKey: string,
    newValue: any,
    fieldLabel: string
  ): MatchResult | null => {
    let targetItem = history.find(h => h.id === invoiceId);
    if (!targetItem) return null;

    const updatedInvoiceData: InvoiceData = JSON.parse(JSON.stringify(targetItem.invoiceData));

    if (!updatedInvoiceData.originalValues) {
      updatedInvoiceData.originalValues = JSON.parse(JSON.stringify(targetItem.invoiceData));
    }

    if (!updatedInvoiceData.editedFieldsNote) {
      updatedInvoiceData.editedFieldsNote = {};
    }

    if (fieldKey.startsWith('lineItems.')) {
      const parts = fieldKey.split('.');
      const idx = parseInt(parts[1], 10);
      const subKey = parts[2];
      if (updatedInvoiceData.lineItems && updatedInvoiceData.lineItems[idx]) {
        (updatedInvoiceData.lineItems[idx] as any)[subKey] = newValue;
      }
    } else {
      (updatedInvoiceData as any)[fieldKey] = newValue;
      if (fieldKey === 'totalDue') {
        updatedInvoiceData.totalDue = typeof newValue === 'number' ? newValue : parseFloat(newValue) || 0;
      } else if (fieldKey === 'supplierName') {
        updatedInvoiceData.supplierName = String(newValue);
      } else if (fieldKey === 'invoiceNumber') {
        updatedInvoiceData.invoiceNumber = String(newValue);
      }
    }

    updatedInvoiceData.editedFieldsNote[fieldKey] = 'Edited by user (via Chatbot)';

    const chronological = [...history].reverse();
    const updatedChronological: HistoryItem[] = [];
    let updatedResult: MatchResult | null = null;

    for (const h of chronological) {
      if (h.id === invoiceId) {
        const newResult = performThreeWayMatch(updatedInvoiceData, pos, grns, updatedChronological);
        updatedResult = newResult;
        updatedChronological.push({
          ...h,
          invoiceData: updatedInvoiceData,
          status: newResult.status,
          result: newResult,
          supplier: updatedInvoiceData.supplierName || 'Unknown',
          invoiceNumber: updatedInvoiceData.invoiceNumber || 'Unknown',
          totalAmount: updatedInvoiceData.totalDue || 0
        });
      } else {
        const newResult = performThreeWayMatch(h.invoiceData, pos, grns, updatedChronological);
        updatedChronological.push({
          ...h,
          status: newResult.status,
          result: newResult
        });
      }
    }

    const newHistory = updatedChronological.reverse();
    setHistory(newHistory);

    addAuditLog(
      'invoice_edited',
      `Invoice #${updatedInvoiceData.invoiceNumber} field '${fieldLabel}' updated to '${newValue}' via Chatbot edit request.`,
      { invoiceNumber: updatedInvoiceData.invoiceNumber, fieldKey, newValue, source: 'chatbot' }
    );

    if (currentInvoice?.invoiceNumber === updatedInvoiceData.invoiceNumber && currentInvoice?.supplierName === updatedInvoiceData.supplierName) {
      setCurrentInvoice(updatedInvoiceData);
      setInvoiceInput(JSON.stringify(updatedInvoiceData, null, 2));
      if (updatedResult) setCurrentResult(updatedResult);
    }

    return updatedResult;
  };

  const handleDeleteInvoice = (itemId: string) => {
    const itemToDelete = history.find(h => h.id === itemId);
    if (!itemToDelete) return;

    const filtered = history.filter(h => h.id !== itemId);
    const chronological = [...filtered].reverse();
    const updatedChronological: HistoryItem[] = [];

    for (const h of chronological) {
      const newResult = performThreeWayMatch(h.invoiceData, pos, grns, updatedChronological);
      updatedChronological.push({
        ...h,
        status: newResult.status,
        result: newResult
      });
    }

    const newHistory = updatedChronological.reverse();
    setHistory(newHistory);

    addAuditLog(
      'invoice_deleted',
      `Deleted Invoice #${itemToDelete.invoiceNumber || 'N/A'} (${itemToDelete.supplier || 'Unknown Supplier'}, $${(itemToDelete.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}) from Session History`,
      {
        invoiceNumber: itemToDelete.invoiceNumber,
        supplier: itemToDelete.supplier,
        totalAmount: itemToDelete.totalAmount,
        invoiceId: itemToDelete.id
      }
    );

    if (currentInvoice?.invoiceNumber === itemToDelete.invoiceNumber && currentInvoice?.supplierName === itemToDelete.supplier) {
      setCurrentResult(null);
      setCurrentInvoice(null);
      setInvoiceInput('');
      setIsOverriding(false);
      setOverrideDecision('Approve for Payment');
      setOverrideReason('');
    } else if (currentInvoice) {
      setCurrentResult(performThreeWayMatch(currentInvoice, pos, grns, newHistory));
    }

    if (selectedHistoryId === itemId) {
      setSelectedHistoryId(null);
    }
  };

  const totalHistoryCount = history.length;
  const clearCount = history.filter(h => h.status === 'clean_match' && (!h.result?.additionalFlags || h.result.additionalFlags.length === 0)).length;
  const issuesCount = history.filter(h => h.status !== 'clean_match' || (h.result?.additionalFlags && h.result.additionalFlags.length > 0)).length;

  if (!isLoggedIn) {
    return (
      <LoginPage
        loginUsername={loginUsername}
        setLoginUsername={setLoginUsername}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        loginError={loginError}
        handleLogin={handleLogin}
      />
    );
  }

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-slate-900 flex overflow-hidden font-sans text-slate-800 dark:text-slate-200 transition-colors duration-200">
      {/* Collapsible Vertical Navigation Sidebar */}
      <Sidebar
        activeTab={currentTab}
        setActiveTab={setCurrentTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        companyTitle={companyTitle}
        setCompanyTitle={setCompanyTitle}
        queueCount={issuesCount}
        historyCount={history.length}
        onLogout={handleLogout}
        currentUser={currentUser}
      />

      {/* Main Right Area Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* Top Header Bar */}
        <header className="py-2.5 px-6 bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0 transition-colors duration-200">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {currentTab === 'queue' ? 'Payment Queue & 3-Way Matcher' :
               currentTab === 'dashboard' ? 'AP Overview Dashboard' :
               currentTab === 'reports' ? 'Financial Audit & Reconciliation Reports' :
               currentTab === 'history' ? 'Payment Session History' :
               currentTab === 'audit_trail' ? 'System Action & Security Audit Trail' :
               'System & Matching Settings'}
            </h2>
          </div>

          {/* Quick Metrics */}
          {hasEntered && currentTab === 'queue' && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">Total</span>
                  <span className="text-xs font-black text-slate-900 dark:text-white font-mono">{totalHistoryCount}</span>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/40 rounded-lg border border-emerald-500/30">
                  <span className="text-[9px] font-bold uppercase text-emerald-400">Clear</span>
                  <span className="text-xs font-black text-emerald-400 font-mono">{clearCount}</span>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/40 rounded-lg border border-amber-500/30">
                  <span className="text-[9px] font-bold uppercase text-amber-400">Issues</span>
                  <span className="text-xs font-black text-amber-400 font-mono">{issuesCount}</span>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 flex overflow-hidden relative min-h-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex-1 flex overflow-hidden min-h-0 w-full"
            >
              {currentTab === 'dashboard' && (
                <DashboardView
                  history={history}
                  posCount={pos.length}
                  grnsCount={grns.length}
                  onNavigateToQueue={() => setCurrentTab('queue')}
                  onNavigateToHistory={() => setCurrentTab('history')}
                  onNavigateToReports={() => setCurrentTab('reports')}
                />
              )}

              {currentTab === 'reports' && (
                <FinancialReportsView
                  history={history}
                  companyTitle={companyTitle}
                />
              )}

              {currentTab === 'settings' && (
                <SettingsView
                  companyTitle={companyTitle}
                  setCompanyTitle={setCompanyTitle}
                  darkMode={darkMode}
                  setDarkMode={setDarkMode}
                  onClearAllData={() => {
                    if (window.confirm("Are you sure you want to reset all data and history?")) {
                      setPos([]);
                      setGrns([]);
                      setHistory([]);
                      setPosLoaded(false);
                      setGrnsLoaded(false);
                      localStorage.clear();
                      window.location.reload();
                    }
                  }}
                />
              )}

              {currentTab === 'audit_trail' && (
                <AuditTrailView
                  logs={auditLogs}
                  currentUser={currentUser.name}
                />
              )}

              {currentTab === 'queue' && (
                <>
            {/* Left Sidebar: Input */}
            <div className="w-[360px] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col shrink-0 transition-colors duration-200 overflow-y-auto min-h-0">
              <div className="p-6 flex flex-col gap-4">
                
                {/* Reference Data Uploads */}
                <div className="flex flex-col gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 mb-2">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Reference Data</h3>
                    {(posLoaded || grnsLoaded) && (
                      <button
                        onClick={() => {
                          setPos([]);
                          setGrns([]);
                          setPosLoaded(false);
                          setGrnsLoaded(false);
                          localStorage.removeItem('boon_huat_pos');
                          localStorage.removeItem('boon_huat_grns');
                        }}
                        className="text-[10px] font-bold text-rose-600 hover:text-rose-500 dark:text-rose-400 dark:hover:text-rose-300 transition-colors cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  {refDataError && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-start justify-between gap-2 animate-in fade-in">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{refDataError}</span>
                      </div>
                      <button
                        onClick={() => setRefDataError(null)}
                        className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 font-bold text-xs shrink-0 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Purchase Orders</span>
                    {posLoaded ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{pos.length} Loaded</span>
                        <label className="cursor-pointer text-[10px] font-bold text-amber-700 dark:text-purple-400 hover:underline">
                          Replace
                          <input type="file" accept=".csv,.xlsx,.xls" onChange={handlePoUpload} onClick={(e) => { (e.target as HTMLInputElement).value = '' }} className="hidden" />
                        </label>
                      </div>
                    ) : (
                      <label className="cursor-pointer text-[10px] font-bold text-amber-700 dark:text-purple-400 hover:underline">Upload CSV / Excel<input type="file" accept=".csv,.xlsx,.xls" onChange={handlePoUpload} className="hidden" /></label>
                    )}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Goods Receipts</span>
                    {grnsLoaded ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{grns.length} Loaded</span>
                        <label className="cursor-pointer text-[10px] font-bold text-amber-700 dark:text-purple-400 hover:underline">
                          Replace
                          <input type="file" accept=".csv,.xlsx,.xls" onChange={handleGrnUpload} onClick={(e) => { (e.target as HTMLInputElement).value = '' }} className="hidden" />
                        </label>
                      </div>
                    ) : (
                      <label className="cursor-pointer text-[10px] font-bold text-amber-700 dark:text-purple-400 hover:underline">Upload CSV / Excel<input type="file" accept=".csv,.xlsx,.xls" onChange={handleGrnUpload} className="hidden" /></label>
                    )}
                  </div>
                </div>

                <UploadArea 
              onUpload={handleUpload} 
              isUploading={isUploading} 
              uploadProgress={uploadProgress} 
              extractionError={extractionError?.message}
              onRetry={() => extractionError?.files && handleUpload(extractionError.files)}
            />

            <div className="flex items-center justify-between mt-4 border-t border-slate-200 dark:border-slate-800 pt-4">
              <label className="text-sm font-bold text-slate-800 dark:text-slate-200">Or Paste Invoice JSON</label>
              {invoiceInput.trim().length > 0 && (
                <button 
                  onClick={() => {
                    setInvoiceInput('');
                    setCurrentResult(null);
                    setCurrentInvoice(null);
                    localStorage.removeItem('boon_huat_invoice_input');
                    localStorage.removeItem('boon_huat_current_result');
                    localStorage.removeItem('boon_huat_current_invoice');
                  }}
                  className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
            <textarea
              className="h-[120px] w-full p-4 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-[11px] leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30 dark:focus:ring-purple-500/40 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors shadow-xs"
              spellCheck="false"
              placeholder='{\n  "supplierName": "...",\n  "invoiceNumber": "..."\n}'
              value={invoiceInput}
              onChange={(e) => setInvoiceInput(e.target.value)}
            />
            <button
              onClick={() => handleCheck()}
              disabled={!invoiceInput.trim() || !posLoaded || !grnsLoaded}
              className="w-full py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:text-white rounded-lg font-bold shadow-lg shadow-yellow-500/20 dark:shadow-purple-900/20 active:transform active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none cursor-pointer"
            >
              Run 3-Way Match Check
            </button>
            {(!posLoaded || !grnsLoaded) && (
              <p className="text-xs text-amber-600 dark:text-amber-500 text-center font-medium">
                Please upload reference data first.
              </p>
            )}
          </div>
        </div>

        {/* Right: Comparison Details Area */}
        <div className="flex-1 p-6 md:p-8 pb-8 md:pb-10 bg-slate-50 dark:bg-slate-900 flex flex-col gap-6 overflow-y-auto min-h-0 transition-colors duration-200">
          {!currentResult ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-3">
              <ShieldCheck className="w-12 h-12 opacity-20" />
              <p className="font-medium text-sm">Paste invoice data and run check to see results.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl dark:shadow-none border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col shrink-0 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto w-full transition-colors duration-200">
              {isFirstTransaction && (
                <div className="bg-sky-50 dark:bg-sky-900/30 px-6 py-2 border-b border-sky-100 dark:border-sky-800/50 flex items-center justify-center">
                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-400 uppercase tracking-widest">
                    First recorded transaction with this supplier
                  </span>
                </div>
              )}
              <div className={cn("p-6 border-b flex items-center justify-between", getStatusHeaderClass(currentResult.status))}>
                <div className="flex items-center gap-4">
                  <div className={cn("w-12 h-12 rounded-full flex items-center justify-center text-white text-2xl", getStatusIconBgClass(currentResult.status))}>
                    {currentResult.status === 'clean_match' ? '✓' : '⚠️'}
                  </div>
                  <div>
                    <h3 className={cn("text-lg font-bold flex items-center gap-2", getStatusTitleClass(currentResult.status))}>
                      {getStatusLabel(currentResult.status)}
                      {(currentResult.status === 'possible_duplicate' || currentResult.additionalFlags?.includes('possible_duplicate')) && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-amber-500/50 text-amber-700 dark:text-purple-400 bg-amber-100 dark:bg-purple-900/30 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          Duplicate
                        </span>
                      )}
                    </h3>
                    <p className={cn("text-sm", getStatusSubtitleClass(currentResult.status))}>
                      Invoice from <strong>{currentInvoice?.supplierName || "Unknown"}</strong> ({currentInvoice?.invoiceNumber || "N/A"})
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("text-[10px] uppercase font-bold", getStatusMetaClass(currentResult.status))}>Status</p>
                  <p className={cn("text-sm font-black tracking-wide uppercase", getStatusMetaTitleClass(currentResult.status))}>
                    {currentResult.autoApprove ? "Clear for Processing" : "Needs Manual Review"}
                  </p>
                </div>
              </div>

              <div className="p-8 flex flex-col gap-8">
                <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-xs">
                  <h4 className="text-xs uppercase font-black text-slate-500 dark:text-slate-400 tracking-widest mb-3">Match Rationale</h4>
                  <p className="text-lg leading-relaxed text-slate-800 dark:text-slate-200">
                    {currentResult.explanation}
                  </p>
                </div>

                {currentResult.additionalFlags && currentResult.additionalFlags.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
                        Additional Flags Detected
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {currentResult.additionalFlags.map((flag, idx) => (
                          <span key={idx} className="px-2.5 py-1 bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-md text-xs font-semibold">
                            {flag === 'possible_duplicate' ? 'Possible Duplicate Detected' : flag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col border-t border-slate-100 dark:border-slate-700 pt-6 gap-6">
                  {currentResult.humanOverride ? (
                    <div className="flex flex-col gap-4">
                      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                        <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">AI Recommendation</p>
                        <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">{currentResult.recommendedAction}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-amber-50 dark:bg-purple-900/20 border border-amber-200 dark:border-purple-800/50">
                        <p className="text-[10px] uppercase font-bold text-amber-700 dark:text-purple-400 tracking-wider mb-1">Human Decision</p>
                        <p className="text-sm text-amber-950 dark:text-purple-100 font-bold mb-2">{currentResult.overrideDecision}</p>
                        <p className="text-sm text-amber-900/80 dark:text-purple-200/80 italic">— "{currentResult.overrideReason}"</p>
                      </div>
                      <div className="flex gap-3 justify-end mt-2">
                        {(currentResult.status === 'clean_match' || (currentResult.humanOverride && currentResult.overrideDecision === 'Approve for Payment')) && (
                          <button
                            onClick={handleSendToPaymentTracker}
                            className={`px-4 py-3 border rounded-lg text-sm font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98] ${
                              sendingToTracker
                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-700 dark:text-amber-400'
                                : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {sendingToTracker ? (
                              <>
                                <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                <span>Opening Payment Tracker...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-4 h-4" />
                                <span>Send to Payment Tracker</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={handleDownloadPaymentTracker}
                          className={`px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98] ${
                            downloaded 
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-400' 
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          {downloaded ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                              <span>Downloaded JSON!</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              <span>Download for Payment Tracker</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Recommended Action:</p>
                          <p className="text-sm text-slate-600 dark:text-slate-400 italic mt-1">{currentResult.recommendedAction}</p>
                        </div>
                        {!isOverriding && (
                          <div className="flex flex-wrap gap-2 sm:gap-3 justify-end shrink-0">
                            {(currentResult.status === 'clean_match' || (currentResult.humanOverride && currentResult.overrideDecision === 'Approve for Payment')) && (
                              <button
                                onClick={handleSendToPaymentTracker}
                                className={`px-4 py-3 border rounded-lg text-sm font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98] ${
                                  sendingToTracker
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-700 dark:text-amber-400'
                                    : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white dark:bg-slate-800'
                                }`}
                              >
                                {sendingToTracker ? (
                                  <>
                                    <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                    <span>Opening Payment Tracker...</span>
                                  </>
                                ) : (
                                  <>
                                    <Download className="w-4 h-4" />
                                    <span>Send to Tracker</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              onClick={handleDownloadPaymentTracker}
                              className={`px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-bold transition-all flex items-center gap-2 cursor-pointer active:scale-[0.98] ${
                                downloaded 
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-400' 
                                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white dark:bg-slate-800'
                              }`}
                            >
                              {downloaded ? (
                                <>
                                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                  <span>Downloaded JSON!</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-4 h-4" />
                                  <span>Download Tracker</span>
                                </>
                              )}
                            </button>
                            <button 
                              onClick={() => setIsOverriding(true)}
                              className="px-4 py-3 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                              Override Decision
                            </button>
                            <button 
                              onClick={handleApprove}
                              className="px-6 py-3 bg-emerald-600 dark:bg-emerald-600 rounded-lg text-sm font-bold text-white shadow-lg shadow-emerald-200 dark:shadow-none hover:bg-emerald-700 active:scale-[0.98] transition-all"
                            >
                              Confirm AI Decision
                            </button>
                          </div>
                        )}
                      </div>

                      {isOverriding && (
                        <div ref={readerOverrideRef} className="mt-4 p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 animate-in fade-in slide-in-from-top-2">
                          <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4">Manual Override</h5>
                          <form onSubmit={(e) => { e.preventDefault(); handleOverrideSubmit(); }} className="flex flex-col gap-4">
                            <div>
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">New Decision</label>
                              <select 
                                value={overrideDecision} 
                                onChange={(e) => setOverrideDecision(e.target.value)}
                                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                              >
                                <option value="Approve for Payment">Approve for Payment</option>
                                <option value="Hold for Review">Hold for Review</option>
                                <option value="Reject">Reject</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Reason for override *</label>
                              <textarea 
                                value={overrideReason} 
                                onChange={(e) => setOverrideReason(e.target.value)}
                                placeholder="Enter detailed reason for override..."
                                rows={3}
                                className="w-full p-3 bg-white dark:bg-white border border-slate-300 dark:border-slate-300 rounded-lg text-sm text-slate-900 dark:text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[90px] resize-y leading-relaxed shadow-xs"
                                required
                              />
                            </div>
                            <div className="flex justify-end gap-3 mt-2">
                              <button 
                                type="button"
                                onClick={() => { setIsOverriding(false); setOverrideReason(''); }}
                                className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                              >
                                Cancel
                              </button>
                              <button 
                                type="submit"
                                disabled={!overrideReason.trim()}
                                className="px-6 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:text-white rounded-lg text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                Save Override Changes
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentResult && (
            <div className="mt-auto flex justify-between items-center px-4 py-3 max-w-4xl mx-auto w-full">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Reference: {currentInvoice?.poReference ? (currentInvoice.poReference.toUpperCase().startsWith('PO') ? currentInvoice.poReference : `PO-${currentInvoice.poReference}`) : "N/A"} | Supplier: {currentInvoice?.supplierName || "N/A"}
              </p>
              <p className="text-[11px] font-bold text-amber-700 dark:text-purple-400">System Active & Reliable</p>
            </div>
          )}
        </div>
          </>
        )}

        {currentTab === 'history' && (
          <div className="flex-1 bg-slate-50 dark:bg-[#0B1120] text-slate-800 dark:text-slate-200 overflow-y-auto min-h-0 p-6 md:p-8 pb-8 md:pb-10 transition-colors duration-200">
            {selectedHistoryId ? (
              <HistoryDetailView 
                item={history.find(h => h.id === selectedHistoryId)!} 
                onClose={() => setSelectedHistoryId(null)}
                onSaveOverride={handleSaveHistoryOverride}
                onDeleteInvoice={handleDeleteInvoice}
                onRerunMatch={(updatedData) => {
                  const itemIndex = history.findIndex(h => h.id === selectedHistoryId);
                  if (itemIndex === -1) return;
                  
                  const chronological = [...history].reverse();
                  const updatedChronological: HistoryItem[] = [];
                  let updatedResult = null;
                  
                  for (let i = 0; i < chronological.length; i++) {
                      const h = chronological[i];
                      if (h.id === selectedHistoryId) {
                          const newResult = performThreeWayMatch(updatedData, pos, grns, updatedChronological);
                          updatedResult = newResult;
                          updatedChronological.push({
                              ...h,
                              invoiceData: updatedData,
                              status: newResult.status,
                              result: newResult,
                              supplier: updatedData.supplierName || 'Unknown',
                              invoiceNumber: updatedData.invoiceNumber || 'Unknown',
                              totalAmount: updatedData.totalDue || 0
                          });
                      } else {
                          const newResult = performThreeWayMatch(h.invoiceData, pos, grns, updatedChronological);
                          updatedChronological.push({
                              ...h,
                              status: newResult.status,
                              result: newResult
                          });
                      }
                  }
                  const newHistory = updatedChronological.reverse();
                  setHistory(newHistory);

                  addAuditLog(
                    'invoice_edited',
                    `Invoice #${updatedData.invoiceNumber || 'N/A'} details manually corrected (Amount: $${(updatedData.totalDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}, Supplier: ${updatedData.supplierName || 'Unknown'})`,
                    { invoiceNumber: updatedData.invoiceNumber, totalAmount: updatedData.totalDue, supplier: updatedData.supplierName }
                  );
                  
                  // Also update reader tab state if it matches the current invoice
                  if (currentInvoice?.invoiceNumber === updatedData.invoiceNumber && currentInvoice?.supplierName === updatedData.supplierName) {
                    setCurrentInvoice(updatedData);
                    setInvoiceInput(JSON.stringify(updatedData, null, 2));
                    if (updatedResult) setCurrentResult(updatedResult);
                  }
                }}
              />
            ) : (
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
              
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Session History</h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Previously processed invoices.</p>
                </div>
                {history.length > 0 && (
                  <button 
                    onClick={() => {
                      setClearHistoryPassword('');
                      setClearHistoryPasswordError('');
                      setShowClearConfirm(true);
                    }}
                    className="flex items-center gap-2 text-rose-500 font-bold hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear All
                  </button>
                )}
              </div>

              {showClearConfirm && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-4 animate-in fade-in zoom-in-95">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold shrink-0">
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Clear All History?</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">This will permanently delete all saved invoice session history. Enter password to confirm.</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 my-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Authorization Password <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="password"
                        placeholder="Enter password (090908)"
                        value={clearHistoryPassword}
                        onChange={(e) => {
                          setClearHistoryPassword(e.target.value);
                          setClearHistoryPasswordError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (clearHistoryPassword !== '090908') {
                              setClearHistoryPasswordError('Incorrect authorization password. Clear action aborted.');
                              return;
                            }
                            const countCleared = history.length;
                            const invNumbers = history.map(h => h.invoiceNumber || 'N/A');
                            setHistory([]);
                            setCurrentResult(null);
                            setCurrentInvoice(null);
                            setInvoiceInput('');
                            setIsOverriding(false);
                            setOverrideDecision('Approve for Payment');
                            setOverrideReason('');
                            setSelectedHistoryId(null);
                            localStorage.removeItem('boon_huat_history');
                            localStorage.removeItem('boon_huat_current_result');
                            localStorage.removeItem('boon_huat_current_invoice');
                            localStorage.removeItem('boon_huat_invoice_input');
                            setShowClearConfirm(false);
                            setClearHistoryPassword('');
                            setClearHistoryPasswordError('');

                            addAuditLog(
                              'invoice_deleted',
                              `Cleared all session history (${countCleared} invoice record(s) deleted)`,
                              { count: countCleared, invoiceNumbers: invNumbers },
                              currentUser.name
                            );
                          }
                        }}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                        autoFocus
                      />
                      {clearHistoryPasswordError && (
                        <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {clearHistoryPasswordError}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-3 mt-1">
                      <button
                        onClick={() => {
                          setShowClearConfirm(false);
                          setClearHistoryPassword('');
                          setClearHistoryPasswordError('');
                        }}
                        className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          if (clearHistoryPassword !== '090908') {
                            setClearHistoryPasswordError('Incorrect authorization password. Clear action aborted.');
                            return;
                          }
                          const countCleared = history.length;
                          const invNumbers = history.map(h => h.invoiceNumber || 'N/A');
                          setHistory([]);
                          setCurrentResult(null);
                          setCurrentInvoice(null);
                          setInvoiceInput('');
                          setIsOverriding(false);
                          setOverrideDecision('Approve for Payment');
                          setOverrideReason('');
                          setSelectedHistoryId(null);
                          localStorage.removeItem('boon_huat_history');
                          localStorage.removeItem('boon_huat_current_result');
                          localStorage.removeItem('boon_huat_current_invoice');
                          localStorage.removeItem('boon_huat_invoice_input');
                          setShowClearConfirm(false);
                          setClearHistoryPassword('');
                          setClearHistoryPasswordError('');

                          addAuditLog(
                            'invoice_deleted',
                            `Cleared all session history (${countCleared} invoice record(s) deleted)`,
                            { count: countCleared, invoiceNumbers: invNumbers },
                            currentUser.name
                          );
                        }}
                        className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-md transition-colors cursor-pointer"
                      >
                        Confirm Clear All
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {history.length > 0 && (() => {
                const cleanCount = history.filter(h => h.status === 'clean_match').length;
                const issuesCount = history.filter(h => h.status !== 'clean_match').length;

                return (
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    {/* Filter Pills */}
                    <div className="flex items-center gap-1.5 bg-slate-200/80 dark:bg-slate-800/80 p-1.5 rounded-xl border border-slate-300/50 dark:border-slate-700">
                      <button 
                        onClick={() => setHistoryFilter('all')}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                          historyFilter === 'all' 
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' 
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        All ({history.length})
                      </button>
                      <button 
                        onClick={() => setHistoryFilter('clear')}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                          historyFilter === 'clear' 
                            ? 'bg-emerald-600 text-white shadow-sm' 
                            : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Clear Invoices ({cleanCount})
                      </button>
                      <button 
                        onClick={() => setHistoryFilter('issues')}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                          historyFilter === 'issues' 
                            ? 'bg-rose-600 text-white shadow-sm' 
                            : 'text-rose-700 dark:text-rose-400 hover:bg-rose-500/10'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Invoices with Issues ({issuesCount})
                      </button>
                    </div>

                    {/* Sort & Excel Export */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center">
                        <ArrowDownUp className="w-3.5 h-3.5 text-amber-500 absolute left-3 pointer-events-none z-10" />
                        <select
                          value={historySortOrder}
                          onChange={(e) => setHistorySortOrder(e.target.value as 'newest' | 'oldest' | 'custom')}
                          className="appearance-none pl-8 pr-8 py-2 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 shadow-sm dark:shadow-none transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-amber-500/50"
                        >
                          <option value="newest" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium">Sort: Newest first</option>
                          <option value="oldest" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium">Sort: Oldest first</option>
                          <option value="custom" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium">Sort: Custom Order</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none z-10" />
                      </div>
                      <button 
                        onClick={handleExportHistoryExcel}
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 shadow-sm dark:shadow-none transition-colors cursor-pointer"
                        title="Export match history as Excel (.xlsx)"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Export as Excel
                      </button>


                      {selectedHistoryIds.length > 0 && (
                        <button 
                          onClick={sendSelectedToTracker}
                          className="flex items-center gap-2 px-4 py-2 bg-yellow-400 hover:bg-yellow-500 border border-yellow-400 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:border-purple-600 dark:text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                        >
                          <Send className="w-4 h-4" />
                          Send Selected ({selectedHistoryIds.length})
                        </button>
                      )}

                      <button 
                        onClick={handleDownloadAllClearInvoicesJSON}
                        disabled={cleanCount === 0}
                        title={cleanCount === 0 ? "No clear invoices to download" : `Download combined JSON for all ${cleanCount} clear invoice(s)`}
                        className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm ${
                          cleanCount > 0 
                            ? (batchTrackerError ? 'bg-rose-600 hover:bg-rose-700 border-rose-600 text-white animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white active:scale-[0.98]')
                            : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
                        }`}
                      >
                        <FileCheck2 className="w-4 h-4" />
                        {batchTrackerError ? 'Too many invoices, please download!' : 'Download Clear Invoices (JSON)'}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {history.length > 1 && (
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                  <p className="flex items-center gap-1.5">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400" />
                    <span>Click & drag the handle on any invoice row to manually organize order</span>
                  </p>
                  {historySortOrder === 'custom' && (
                    <span className="text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-800/80 text-[11px]">
                      Custom Drag Order
                    </span>
                  )}
                </div>
              )}

              <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-lg dark:shadow-2xl">
                {(() => {
                  const filtered = history.filter(item => {
                    if (historyFilter === 'clear') return item.status === 'clean_match';
                    if (historyFilter === 'issues') return item.status !== 'clean_match';
                    return true;
                  });

                  if (historySortOrder === 'newest') {
                    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
                  } else if (historySortOrder === 'oldest') {
                    filtered.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                  }

                  if (history.length === 0) {
                    return (
                      <div className="p-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                        No history found in this session.
                      </div>
                    );
                  }

                  if (filtered.length === 0) {
                    return (
                      <div className="p-12 text-center text-slate-400 dark:text-slate-500 font-medium flex flex-col items-center gap-3">
                        <p>No {historyFilter === 'clear' ? 'clear invoices' : 'invoices with issues'} found in history.</p>
                        <button 
                          onClick={() => setHistoryFilter('all')}
                          className="px-3.5 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          Show All ({history.length}) Invoices
                        </button>
                      </div>
                    );
                  }

                  return (
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-purple-900/30 text-sm font-semibold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#131224]">
                          <th className="w-8 pl-4 pr-1 py-4">
                            <input
                              type="checkbox"
                              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                              checked={filtered.filter(item => item.status === 'clean_match').length > 0 && selectedHistoryIds.length === filtered.filter(item => item.status === 'clean_match').length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedHistoryIds(filtered.filter(item => item.status === 'clean_match').map(item => item.id));
                                } else {
                                  setSelectedHistoryIds([]);
                                }
                              }}
                            />
                          </th>
                          <th className="w-8 pl-1 pr-1 py-4"></th>
                          <th className="px-6 py-4">Time</th>
                          <th className="px-6 py-4">Invoice Date</th>
                          <th className="px-6 py-4">Supplier</th>
                          <th className="px-6 py-4">Invoice #</th>
                          <th className="px-6 py-4">Total Due</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-purple-900/20">
                        {filtered.map((item) => (
                        <tr 
                          key={item.id}
                          draggable={true}
                          onDragStart={(e) => handleDragStart(e, item.id)}
                          onDragOver={(e) => handleDragOver(e, item.id)}
                          onDrop={(e) => handleDrop(e, item.id)}
                          onDragEnd={handleDragEnd}
                          className={cn(
                            "transition-all cursor-pointer group select-none",
                            draggedHistoryId === item.id 
                              ? "opacity-30 bg-amber-100/50 dark:bg-purple-900/30 scale-[0.99]" 
                              : dragOverHistoryId === item.id 
                              ? "border-t-2 border-amber-500 bg-amber-50 dark:bg-purple-900/20" 
                              : "hover:bg-amber-50/50 dark:hover:bg-purple-900/20"
                          )}
                          onClick={() => {
                            if (isDraggingRef.current) return;
                            setSelectedHistoryId(item.id);
                          }}
                        >
                          <td className="w-8 pl-4 pr-1 py-4" onClick={(e) => e.stopPropagation()}>
                            {item.status === 'clean_match' && (
                              <input
                                type="checkbox"
                                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                                checked={selectedHistoryIds.includes(item.id)}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  if (e.target.checked) {
                                    setSelectedHistoryIds([...selectedHistoryIds, item.id]);
                                  } else {
                                    setSelectedHistoryIds(selectedHistoryIds.filter(id => id !== item.id));
                                  }
                                }}
                              />
                            )}
                          </td>
                          <td className="w-8 pl-1 pr-1 py-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 cursor-grab active:cursor-grabbing">
                            <GripVertical className="w-4 h-4" />
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                            {new Date(item.timestamp).toLocaleTimeString(undefined, {
                              hour: 'numeric',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                            {item.invoiceData.invoiceDate || 'N/A'}
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <span className="opacity-50">📄</span> {item.supplier}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                            {item.invoiceNumber}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-900 dark:text-white">
                            {item.totalAmount}
                          </td>
                          <td className="px-6 py-4 flex items-center gap-2">
                            <span className={cn(
                              "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border",
                              item.status === 'clean_match' ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/20' :
                              item.status === 'no_po_found' ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/20' :
                              'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/20'
                            )}>
                              {item.status === 'no_po_found' ? 'No PO' : item.status === 'clean_match' ? 'Clear' : 'Review'}
                          </span>
                          {(item.status === 'possible_duplicate' || item.result.additionalFlags?.includes('possible_duplicate')) && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-amber-500/30 text-amber-700 dark:text-purple-400 bg-amber-100 dark:bg-purple-900/20 flex items-center gap-1 shrink-0" title="Duplicate invoice">
                              <AlertCircle className="w-3 h-3" />
                              <span>Duplicate invoice</span>
                            </span>
                          )}
                        </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {item.status === 'clean_match' && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    sendHistoryItemToTracker(item);
                                  }}
                                  className="p-2 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-purple-400 transition-all cursor-pointer"
                                  title="Send to Payment Tracker"
                                >
                                  <Send className="w-4 h-4" />
                                </button>
                              )}
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteInvoice(item.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-rose-400 transition-all cursor-pointer"
                                title="Delete record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-400" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  );
                })()}
              </div>
            </div>
            )}
          </div>
        )}
            </motion.div>
        </AnimatePresence>
      </main>
      </div>
      {hasEntered && <Chatbot grns={grns} history={history} onApplyChatbotEdit={handleApplyChatbotEdit} />}
      <BatchUploadModal
        files={batchFiles}
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        onBatchComplete={handleBatchComplete}
      />
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-200 dark:border-slate-700 max-w-sm w-full">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Confirm Logout</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">Are you sure you want to log out of your account?</p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={confirmLogout}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


