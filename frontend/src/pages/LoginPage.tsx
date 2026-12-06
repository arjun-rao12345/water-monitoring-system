import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Droplets, 
  Lock, 
  User, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  Loader2, 
  ShieldCheck,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

interface LoginPageProps {
  onSwitchToRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSwitchToRegister }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      errors.username = 'Please enter your username.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (password.length < 4) {
      errors.password = 'Password must be at least 4 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      setError('');
      await login(username.trim(), password);
    } catch (err: any) {
      console.error('Login error', err);
      const detail = err?.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (err?.message) {
        setError(err.message);
      } else {
        setError('Invalid username or password. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setFieldErrors({});
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 selection:bg-teal-600 selection:text-white relative">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Brand Mark */}
        <div className="inline-flex p-3 rounded-2xl bg-navy-900 text-teal-400 shadow-md mb-4 ring-1 ring-slate-900/10">
          <Droplets className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900">
          Aqua<span className="text-teal-600">Trust</span>
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
          Enterprise Water Quality & Anomaly Detection Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-slate-200/90 py-8 px-6 sm:px-10 rounded-2xl shadow-card space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sign in to your account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Access real-time telemetry, source management and analytics
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Username Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors({ ...fieldErrors, username: undefined });
                  }}
                  placeholder="e.g. admin"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition ${
                    fieldErrors.username
                      ? 'border-rose-400 ring-2 ring-rose-100'
                      : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100'
                  }`}
                  disabled={isSubmitting}
                  autoComplete="username"
                  required
                />
              </div>
              {fieldErrors.username && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.username}</p>
              )}
            </div>

            {/* Password Input with Visibility Toggle */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                  }}
                  placeholder="Enter password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition ${
                    fieldErrors.password
                      ? 'border-rose-400 ring-2 ring-rose-100'
                      : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100'
                  }`}
                  disabled={isSubmitting}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition p-1"
                  title={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">{fieldErrors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 mt-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4 text-teal-400" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-center space-x-1.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>One-Click Role Demonstration</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 transition text-center group cursor-pointer"
              >
                <div className="font-bold text-xs text-navy-900 group-hover:text-teal-700">Admin</div>
                <div className="text-[10px] text-slate-500 font-mono">admin123</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('operator', 'operator123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 transition text-center group cursor-pointer"
              >
                <div className="font-bold text-xs text-navy-900 group-hover:text-teal-700">Operator</div>
                <div className="text-[10px] text-slate-500 font-mono">operator123</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('viewer', 'viewer123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 transition text-center group cursor-pointer"
              >
                <div className="font-bold text-xs text-navy-900 group-hover:text-teal-700">Auditor</div>
                <div className="text-[10px] text-slate-500 font-mono">viewer123</div>
              </button>
            </div>
          </div>

          {/* Switch to Register */}
          <div className="text-center pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-xs text-slate-600 hover:text-navy-900 transition"
            >
              Don't have an account? <span className="text-teal-700 font-semibold underline decoration-teal-600/40 underline-offset-4">Register here</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
