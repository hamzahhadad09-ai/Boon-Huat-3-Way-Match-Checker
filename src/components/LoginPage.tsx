import React from 'react';
import { Building2, Eye, EyeOff, User, Lock, Sparkles, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginPageProps {
  loginUsername: string;
  setLoginUsername: (username: string) => void;
  loginPassword: string;
  setLoginPassword: (password: string) => void;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  loginError: boolean;
  handleLogin: (e: React.FormEvent) => void;
}

export function LoginPage({
  loginUsername,
  setLoginUsername,
  loginPassword,
  setLoginPassword,
  showPassword,
  setShowPassword,
  loginError,
  handleLogin,
}: LoginPageProps) {
  return (
    <div className="min-h-screen w-full bg-[#080711] flex flex-col items-center justify-center font-sans text-white p-4 relative overflow-hidden">
      {/* Glow Effect Background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[420px] relative z-10 flex flex-col items-center"
      >
        {/* Top Building Icon with Purple Glow */}
        <div className="mb-6 relative">
          <div className="absolute inset-0 bg-purple-600/40 rounded-2xl blur-xl" />
          <div className="w-16 h-16 bg-[#16122d] border border-purple-500/40 rounded-2xl flex items-center justify-center relative shadow-lg shadow-purple-900/50">
            <Building2 className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            <span className="text-yellow-400">Boon Huat</span>{' '}
            <span className="text-fuchsia-400">Hardware</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 font-medium">
            Payment Tracker Extraction Portal
          </p>
        </div>

        {/* Outer Form Card */}
        <div className="w-full bg-[#110f23] border border-slate-800/80 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-6">
          {/* Demo Credentials Box */}
          <div className="bg-[#181533] border border-purple-900/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3 text-purple-300 text-xs font-bold">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Demo Credentials Autofill</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setLoginUsername('madamlim');
                  setLoginPassword('madamlim123');
                }}
                className="bg-[#110f23] border border-slate-700/60 hover:border-purple-500/80 rounded-xl p-2.5 text-left transition-all group cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                  Staff (Madam Lim)
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  madamlim / madamlim123
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginUsername('admin');
                  setLoginPassword('admin123');
                }}
                className="bg-[#110f23] border border-slate-700/60 hover:border-purple-500/80 rounded-xl p-2.5 text-left transition-all group cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                  Admin User
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  admin / admin123
                </div>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-purple-400" />
                <span>Username</span>
              </label>
              <input
                type="text"
                placeholder="Enter username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full bg-[#0b0a17] border border-slate-800 focus:border-purple-500 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-[#0b0a17] border border-slate-800 focus:border-purple-500 rounded-xl py-3 px-4 pr-11 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400 text-center font-medium">
                Invalid username or password.
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 mt-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-900/50 cursor-pointer active:scale-[0.99]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-[11px] text-slate-500 mt-8 font-medium">
          Boon Huat Hardware & Supplies Pte Ltd © 2026
        </div>
      </motion.div>
    </div>
  );
}
