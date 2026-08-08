import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  FileText, 
  Database, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Sun, 
  Moon, 
  LogOut, 
  FileCheck2, 
  Pencil, 
  Check, 
  X,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  History
} from 'lucide-react';
import { cn } from '../utils';
import { UserProfile } from '../types';

export type NavTab = 'dashboard' | 'queue' | 'reports' | 'history' | 'audit_trail' | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  companyTitle: string;
  setCompanyTitle: (title: string) => void;
  queueCount: number;
  historyCount: number;
  auditCount?: number;
  onLogout: () => void;
  currentUser?: UserProfile;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  darkMode,
  setDarkMode,
  companyTitle,
  setCompanyTitle,
  queueCount,
  historyCount,
  onLogout,
  currentUser
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(companyTitle);

  const handleSaveTitle = () => {
    if (tempTitle.trim()) {
      setCompanyTitle(tempTitle.trim());
    } else {
      setTempTitle(companyTitle);
    }
    setIsEditingTitle(false);
  };

  const handleCancelTitle = () => {
    setTempTitle(companyTitle);
    setIsEditingTitle(false);
  };

  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'queue' as NavTab,
      label: 'Payment Queue',
      icon: ClipboardList,
      badge: queueCount > 0 ? queueCount : null,
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-300/50 dark:border-amber-500/30',
    },
    {
      id: 'reports' as NavTab,
      label: 'Financial Reports',
      icon: FileText,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'history' as NavTab,
      label: 'Payment History',
      icon: Database,
      badge: historyCount,
      badgeColor: 'bg-amber-100 text-amber-800 dark:bg-purple-500/20 dark:text-purple-300 border border-amber-300/50 dark:border-purple-500/30',
    },
    {
      id: 'audit_trail' as NavTab,
      label: 'Audit Trail',
      icon: History,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'settings' as NavTab,
      label: 'Settings',
      icon: Settings,
      badge: null,
      badgeColor: '',
    },
  ];

  return (
    <aside
      className={cn(
        "h-full bg-white dark:bg-[#131224] border-r border-slate-200 dark:border-purple-900/30 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out relative z-30 select-none shadow-xs",
        isCollapsed ? "w-20" : "w-72"
      )}
    >
      {/* Sidebar Header & Branding */}
      <div className="flex flex-col">
        <div className={cn(
          "p-4 border-b border-slate-100 dark:border-purple-900/20 flex items-center justify-between gap-3 min-h-[72px]",
          isCollapsed ? "px-3 justify-center" : "px-4"
        )}>
          {!isCollapsed ? (
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400/30 to-amber-500/20 border border-amber-400/50 text-amber-700 dark:from-purple-500/20 dark:to-purple-600/10 dark:border-purple-500/30 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-xs">
                <FileCheck2 className="w-5 h-5" />
              </div>

              {isEditingTitle ? (
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <input
                    type="text"
                    value={tempTitle}
                    onChange={(e) => setTempTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTitle();
                      if (e.key === 'Escape') handleCancelTitle();
                    }}
                    autoFocus
                    className="w-full text-xs font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 border border-amber-500 dark:border-purple-500 rounded text-slate-900 dark:text-white focus:outline-hidden"
                  />
                  <button
                    onClick={handleSaveTitle}
                    className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded cursor-pointer"
                    title="Save title"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleCancelTitle}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded cursor-pointer"
                    title="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col min-w-0 flex-1 group/title">
                  <div className="flex items-start gap-1.5">
                    <h1 
                      className="text-xs font-extrabold tracking-tight text-amber-900 dark:text-purple-300 whitespace-normal break-words leading-snug cursor-pointer hover:text-amber-700 dark:hover:text-purple-200 transition-colors"
                      title={companyTitle}
                      onClick={() => {
                        setTempTitle(companyTitle);
                        setIsEditingTitle(true);
                      }}
                    >
                      {companyTitle}
                    </h1>
                    <button
                      onClick={() => {
                        setTempTitle(companyTitle);
                        setIsEditingTitle(true);
                      }}
                      className="opacity-0 group-hover/title:opacity-100 p-0.5 text-slate-400 hover:text-amber-700 dark:hover:text-purple-400 transition-all cursor-pointer shrink-0"
                      title="Edit company title"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[10px] font-semibold text-amber-700 dark:text-purple-400 tracking-wider uppercase mt-0.5">
                    AP 3-Way Matcher
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400/30 to-amber-500/20 border border-amber-400/50 text-amber-700 dark:from-purple-500/20 dark:to-purple-600/10 dark:border-purple-500/30 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-xs">
              <FileCheck2 className="w-5 h-5" />
            </div>
          )}

          {/* Collapse/Expand Toggle Button */}
          <button
            onClick={() => setIsCollapsed(prev => !prev)}
            className={cn(
              "p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer shrink-0",
              isCollapsed && "mt-1"
            )}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Navigation Items List */}
        <nav className="p-3 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <div key={item.id} className="relative group">
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer relative",
                    isCollapsed ? "justify-center px-0" : "justify-between",
                    isActive
                      ? "bg-amber-400/20 text-amber-950 dark:bg-purple-950/60 dark:text-purple-300 font-bold border border-amber-400/60 dark:border-purple-500/30 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-amber-100/50 dark:hover:bg-purple-900/20"
                  )}
                >
                  {/* Active Indicator Bar */}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-amber-500 dark:bg-purple-400 rounded-r-full" />
                  )}

                  <div className="flex items-center gap-3">
                    <Icon className={cn(
                      "w-5 h-5 shrink-0 transition-colors",
                      isActive ? "text-amber-700 dark:text-purple-400" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
                    )} />

                    {!isCollapsed && (
                      <span className="truncate text-xs tracking-tight">
                        {item.label}
                      </span>
                    )}
                  </div>

                  {/* Dynamic Badge (Expanded View) */}
                  {!isCollapsed && item.badge !== null && item.badge !== undefined && (
                    <span className={cn(
                      "px-2 py-0.5 text-[10px] font-extrabold font-mono rounded-full shrink-0",
                      item.badgeColor
                    )}>
                      {item.badge}
                    </span>
                  )}
                </button>

                {/* Floating Tooltip (Collapsed View) */}
                {isCollapsed && (
                  <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-200 pointer-events-none bg-slate-900 dark:bg-[#16152B] text-white text-xs px-3 py-1.5 rounded-lg shadow-xl border border-purple-900/40 whitespace-nowrap z-50 flex items-center gap-2">
                    <span>{item.label}</span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className={cn(
                        "px-1.5 py-0.2 text-[10px] font-mono font-bold rounded-full",
                        item.badgeColor
                      )}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer Section */}
      <div className="p-3 border-t border-slate-100 dark:border-purple-900/20 space-y-2">
        {/* Dark/Light Theme Toggle */}
        <div className="relative group">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-purple-900/20 transition-colors cursor-pointer",
              isCollapsed && "justify-center px-0"
            )}
            title="Toggle Light/Dark Theme"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <Moon className="w-5 h-5 text-slate-600 dark:text-slate-300 shrink-0" />
            )}

            {!isCollapsed && (
              <div className="flex items-center justify-between w-full">
                <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
                <span className="text-[10px] uppercase tracking-widest font-mono text-slate-400">
                  {darkMode ? "Dark" : "Light"}
                </span>
              </div>
            )}
          </button>

          {isCollapsed && (
            <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-200 pointer-events-none bg-slate-900 dark:bg-[#16152B] text-white text-xs px-3 py-1.5 rounded-lg shadow-xl border border-purple-900/40 whitespace-nowrap z-50">
              {darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            </div>
          )}
        </div>

        {/* User Profile & Sign Out */}
        <div className={cn(
          "pt-2 border-t border-slate-100 dark:border-purple-900/20 flex items-center justify-between gap-2",
          isCollapsed ? "flex-col items-center" : "px-1"
        )}>
          {!isCollapsed ? (
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-purple-950 border border-amber-300 dark:border-purple-800/60 flex items-center justify-center text-amber-800 dark:text-purple-300 shrink-0 font-bold text-xs uppercase">
                {currentUser?.avatarText ? currentUser.avatarText : (currentUser?.name ? currentUser.name.slice(0, 2) : <User className="w-4 h-4" />)}
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight" title={currentUser?.name || 'AP Admin'}>
                  {currentUser?.name || 'AP Admin'}
                </span>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate" title={currentUser?.role || 'Boon Huat Supplies'}>
                  {currentUser?.role || 'Boon Huat Supplies'}
                </span>
              </div>
            </div>
          ) : (
            <div 
              className="w-8 h-8 rounded-full bg-amber-100 dark:bg-purple-950 border border-amber-300 dark:border-purple-800/60 flex items-center justify-center text-amber-800 dark:text-purple-300 shrink-0 font-bold text-xs uppercase"
              title={`${currentUser?.name || 'User'} (${currentUser?.role || ''})`}
            >
              {currentUser?.avatarText ? currentUser.avatarText : (currentUser?.name ? currentUser.name.slice(0, 2) : <User className="w-4 h-4" />)}
            </div>
          )}

          <div className="relative group">
            <button
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
              title={`Sign Out (${currentUser?.name || 'User'})`}
            >
              <LogOut className="w-4 h-4" />
            </button>

            {isCollapsed && (
              <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-200 pointer-events-none bg-rose-900 text-white text-xs px-3 py-1.5 rounded-lg shadow-xl border border-rose-700 whitespace-nowrap z-50">
                Sign Out ({currentUser?.name || 'User'})
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
