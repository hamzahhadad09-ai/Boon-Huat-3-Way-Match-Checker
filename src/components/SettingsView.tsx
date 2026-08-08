import React, { useState } from 'react';
import { 
  Settings, 
  Building2, 
  Sliders, 
  ShieldCheck, 
  Sun, 
  Moon, 
  RotateCcw, 
  Check, 
  Save, 
  AlertTriangle,
  Info
} from 'lucide-react';

interface SettingsViewProps {
  companyTitle: string;
  setCompanyTitle: (title: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  onClearAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  companyTitle,
  setCompanyTitle,
  darkMode,
  setDarkMode,
  onClearAllData
}) => {
  const [inputTitle, setInputTitle] = useState(companyTitle);
  const [priceTolerance, setPriceTolerance] = useState(() => {
    return localStorage.getItem('boon_huat_price_tolerance') || '0';
  });
  const [qtyTolerance, setQtyTolerance] = useState(() => {
    return localStorage.getItem('boon_huat_qty_tolerance') || '0';
  });
  const [autoApproveClean, setAutoApproveClean] = useState(() => {
    return localStorage.getItem('boon_huat_auto_approve') !== 'false';
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputTitle.trim()) {
      setCompanyTitle(inputTitle.trim());
    }
    localStorage.setItem('boon_huat_price_tolerance', priceTolerance);
    localStorage.setItem('boon_huat_qty_tolerance', qtyTolerance);
    localStorage.setItem('boon_huat_auto_approve', autoApproveClean.toString());

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="flex-1 w-full h-full overflow-y-auto p-6 md:p-8 space-y-8 bg-slate-50 dark:bg-[#0D0D17] text-slate-800 dark:text-slate-100">
      <div className="border-b border-slate-200 dark:border-purple-900/30 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-amber-900 dark:text-purple-300 tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-amber-700 dark:text-purple-400" />
            AP System & Matching Settings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure company profile, tolerance levels, theme, and 3-way matching preferences
          </p>
        </div>

        {savedSuccess && (
          <div className="p-3 px-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 shadow-xs">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Settings updated and saved successfully!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSaveSettings} className="w-full space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Company Profile Section */}
          <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-bold text-amber-900 dark:text-purple-300 flex items-center gap-2 mb-4">
                <Building2 className="w-5 h-5 text-amber-700 dark:text-purple-500" />
                Company & Entity Information
              </h3>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Company / Entity Title
                </label>
                <input
                  type="text"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-purple-900/40 bg-slate-50 dark:bg-[#131224] text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  placeholder="e.g. Boon Huat Hardware & Supplies Pte Ltd"
                />
                <p className="text-[11px] text-slate-400">
                  This title is displayed across the navigation sidebar, header banners, and financial audit reports.
                </p>
              </div>
            </div>
          </div>

          {/* Display Preferences */}
          <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-bold text-amber-900 dark:text-purple-300 flex items-center gap-2 mb-4">
                <Sun className="w-5 h-5 text-amber-500" />
                Appearance & Theme
              </h3>

              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-[#131224] rounded-xl border border-slate-200 dark:border-purple-900/20">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Dark Mode Palette
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Switch between high-contrast light layout and twilight dark theme.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  className="px-4 py-2 bg-slate-200 dark:bg-[#18162A] text-slate-900 dark:text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border border-slate-300 dark:border-purple-900/30 shrink-0"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                  {darkMode ? 'Dark Enabled' : 'Light Enabled'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Way Matching Rules & Tolerances */}
        <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs space-y-6">
          <h3 className="text-base font-bold text-amber-900 dark:text-purple-300 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-700 dark:text-purple-500" />
            3-Way Matching Rules & Tolerances
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 p-4 bg-slate-50/50 dark:bg-[#131224]/50 rounded-xl border border-slate-100 dark:border-purple-900/20">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Unit Price Variance Buffer (%)
              </label>
              <select
                value={priceTolerance}
                onChange={(e) => setPriceTolerance(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-purple-900/40 bg-white dark:bg-[#131224] text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer"
              >
                <option value="0">0% (Strict Exact Match)</option>
                <option value="0.5">0.5% Allowance Buffer</option>
                <option value="1">1.0% Allowance Buffer</option>
                <option value="2">2.0% Allowance Buffer</option>
              </select>
              <p className="text-[11px] text-slate-400">
                Unit price differences beyond this buffer trigger a price mismatch discrepancy flag.
              </p>
            </div>

            <div className="space-y-2 p-4 bg-slate-50/50 dark:bg-[#131224]/50 rounded-xl border border-slate-100 dark:border-purple-900/20">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Quantity Variance Buffer (Units)
              </label>
              <select
                value={qtyTolerance}
                onChange={(e) => setQtyTolerance(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-purple-900/40 bg-white dark:bg-[#131224] text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer"
              >
                <option value="0">0 Units (Strict Exact Quantity Match)</option>
                <option value="1">1 Unit Buffer</option>
              </select>
              <p className="text-[11px] text-slate-400">
                Strict quantity verification compares PO ordered vs GRN received vs Invoice invoiced items.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-purple-900/20 flex items-center justify-between p-4 bg-slate-50/50 dark:bg-[#131224]/50 rounded-xl border border-slate-100 dark:border-purple-900/20">
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                Auto-Approve Clean Matches
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Automatically mark autoApprove as true for clean matches without discrepancies.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoApproveClean}
              onChange={(e) => setAutoApproveClean(e.target.checked)}
              className="w-5 h-5 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer shrink-0"
            />
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="bg-white dark:bg-[#18162A] rounded-2xl border border-slate-200 dark:border-purple-900/30 p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClearAllData}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All Application Data
          </button>

          <button
            type="submit"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-700 dark:text-white font-bold text-xs rounded-xl shadow-md shadow-yellow-500/20 dark:shadow-purple-900/20 cursor-pointer transition-all active:scale-[0.98]"
          >
            <Save className="w-4 h-4" />
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
};
