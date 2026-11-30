import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, Eye, EyeOff, Sparkles, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';

export const AuthModal = ({ isOpen, onClose, initialMode = 'login', promptMessage, onLoginSuccess, onSuccess }) => {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sync mode if initialMode changes
  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
      setErrorMsg('');
    }
  }, [initialMode, isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      const data = mode === 'signup'
        ? await authService.signup({ name, email, password })
        : await authService.login({ email, password });

      const callback = onLoginSuccess || onSuccess;
      if (callback && data?.user) {
        callback(data.user);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop with soft blur */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#12111c]/30 backdrop-blur-md transition-opacity duration-300"
      />

      {/* Modal Card */}
      <div className="animate-modal-in relative w-full max-w-md rounded-3xl glass-surface-active bg-white/90 p-6 sm:p-8 shadow-2xl border border-violet-500/20 z-10 select-none overflow-hidden">
        
        {/* Subtle Ambient Light Shimmer at top */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-[#7a758d] hover:text-[#181622] hover:bg-violet-500/10 active:scale-95 transition-all duration-200 cursor-pointer apple-focus-ring group"
        >
          <X className="w-4 h-4 stroke-[2] transition-transform duration-200 group-hover:rotate-90" />
        </button>

        {/* Brand Mark & Title */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-violet-600/10 border border-violet-500/20 text-violet-600 mb-3 shadow-xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 id="auth-modal-title" className="text-xl sm:text-2xl font-light tracking-tight text-[#161421]">
            {mode === 'login' ? 'Welcome back to Nexus' : 'Create your Nexus ID'}
          </h2>
          <p className="text-xs sm:text-sm text-[#666178] mt-1 font-normal">
            {promptMessage || (mode === 'login' ? 'Sign in to access your synchronized search history' : 'Join a quiet, distraction-free search experience')}
          </p>
        </div>

        {/* Segmented Pill Tabs */}
        <div className="relative flex p-1 rounded-full bg-violet-500/10 border border-violet-500/10 mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-full transition-all duration-200 cursor-pointer apple-focus-ring ${
              mode === 'login'
                ? 'bg-white text-[#191724] shadow-xs'
                : 'text-[#6e6a82] hover:text-[#191724]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-full transition-all duration-200 cursor-pointer apple-focus-ring ${
              mode === 'signup'
                ? 'bg-white text-[#191724] shadow-xs'
                : 'text-[#6e6a82] hover:text-[#191724]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {mode === 'signup' && (
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a859e]" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/70 border border-violet-500/15 text-[14px] text-[#1b1928] placeholder-[#9591a7] outline-none focus:border-violet-500/40 focus:bg-white transition-all shadow-2xs"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a859e]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/70 border border-violet-500/15 text-[14px] text-[#1b1928] placeholder-[#9591a7] outline-none focus:border-violet-500/40 focus:bg-white transition-all shadow-2xs"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a859e]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/70 border border-violet-500/15 text-[14px] text-[#1b1928] placeholder-[#9591a7] outline-none focus:border-violet-500/40 focus:bg-white transition-all shadow-2xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a859e] hover:text-[#211f30] p-1 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                className="text-[11px] text-violet-700 hover:text-violet-900 font-medium cursor-pointer transition-colors"
              >
                Forgot password?
              </button>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 shadow-sm shadow-violet-600/30 cursor-pointer"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-5 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-violet-500/10" />
          </div>
          <span className="relative bg-white/90 px-3 text-[11px] text-[#8e8a9f] uppercase tracking-wider font-medium">
            or continue with
          </span>
        </div>

        {/* Social Options */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/80 hover:bg-white border border-violet-500/15 text-xs text-[#2c293a] font-medium transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.64 1.35-.57.65-.98 1.72-.85 2.74 1.01.08 2.05-.53 2.57-1.24z"/>
            </svg>
            <span>Apple</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/80 hover:bg-white border border-violet-500/15 text-xs text-[#2c293a] font-medium transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Google</span>
          </button>
        </div>

        {/* Security / Privacy footnote */}
        <div className="mt-5 text-center space-y-1 text-[11px] text-[#8e8a9f]">
          <div className="flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
            <span>Cookie-backed session &bull; Role-protected analytics</span>
          </div>
          <div className="text-[10px] text-[#7a758d]">
            Admin demo: <code className="text-violet-700 font-medium">admin@nexus.ai</code> / <code className="text-violet-700 font-medium">admin123</code>
          </div>
        </div>

      </div>
    </div>
  );
};
