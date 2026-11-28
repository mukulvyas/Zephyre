import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { registerUser, loginUser, loginAsGuest } from '../lib/auth';
import { User, Lock, UserPlus, LogIn, Sparkles, ShieldCheck, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { UserProfile } from '../types';

interface LoginProps {
  onLoginSuccess: (profile: UserProfile) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        const res = registerUser(username, password, fullName);
        if (!res.success) {
          setError(res.error || 'Failed to create account.');
          setLoading(false);
          return;
        }
        if (res.account) {
          onLoginSuccess(res.account.profile);
          navigate('/onboarding');
        }
      } else {
        const res = loginUser(username, password);
        if (!res.success) {
          setError(res.error || 'Failed to sign in.');
          setLoading(false);
          return;
        }
        if (res.account) {
          onLoginSuccess(res.account.profile);
          if (res.account.profile.isOnboarded) {
            navigate('/');
          } else {
            navigate('/onboarding');
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = () => {
    const account = loginAsGuest();
    onLoginSuccess(account.profile);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center pt-6">
        <Logo size="lg" className="mb-2" />
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
          <Sparkles className="w-3.5 h-3.5" />
          Personal Air Quality Coach
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight mt-1">
          {isRegister ? 'Create Your Account' : 'Welcome to Zephyre'}
        </h1>
        <p className="text-xs sm:text-sm text-on-surface-variant max-w-xs mt-1 leading-relaxed">
          {isRegister
            ? 'Set up an individual profile to store your family safety shields and live habits.'
            : 'Sign in to access your personal real-time clean air routines and home sanctuary.'}
        </p>

        {/* User-friendly Floating Capsule Segmented Toggle */}
        <div className="w-full max-w-sm mt-6 p-1.5 bg-surface-container-low rounded-full border border-outline-variant/25 shadow-inner flex items-center relative">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
              !isRegister
                ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-outline-variant/15'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <LogIn className={`w-3.5 h-3.5 ${!isRegister ? 'text-primary' : 'text-on-surface-variant'}`} />
            <span>Sign In</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError(null);
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
              isRegister
                ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-outline-variant/15'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <UserPlus className={`w-3.5 h-3.5 ${isRegister ? 'text-primary' : 'text-on-surface-variant'}`} />
            <span>Create Account</span>
          </button>
        </div>
      </div>

      {/* Main Auth Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-sm border border-outline-variant/25 flex flex-col gap-4 text-left my-4"
      >
        {error && (
          <div className="p-3.5 rounded-full bg-error-container text-on-error-container text-xs flex items-center gap-2.5 px-4 animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-error" />
            <span className="font-semibold">{error}</span>
          </div>
        )}

        {isRegister && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface flex items-center gap-1.5 ml-1">
              <User className="w-3.5 h-3.5 text-primary" />
              <span>Full Name or Nickname</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex or Priya"
              className="w-full h-12 px-5 rounded-full bg-surface-container-low text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 shadow-inner transition"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-on-surface flex items-center gap-1.5 ml-1">
            <User className="w-3.5 h-3.5 text-primary" />
            <span>Username</span>
          </label>
          <input
            type="text"
            required
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Choose username (e.g. alex24)"
            className="w-full h-12 px-5 rounded-full bg-surface-container-low text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 shadow-inner transition"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-on-surface flex items-center gap-1.5 ml-1">
            <Lock className="w-3.5 h-3.5 text-primary" />
            <span>Password</span>
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full h-12 pl-5 pr-12 rounded-full bg-surface-container-low text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary border border-outline-variant/30 shadow-inner transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-4 text-on-surface-variant hover:text-on-surface p-1 transition cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-4 rounded-full bg-primary text-on-primary font-bold text-sm shadow-sm hover:bg-primary-container transition active:scale-98 mt-2 flex items-center justify-center gap-2 cursor-pointer"
        >
          {isRegister ? (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </>
          )}
        </button>

        {/* Quick switcher helper */}
        <div className="flex items-center justify-center pt-2 text-xs text-on-surface-variant">
          {isRegister ? (
            <span>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setError(null);
                }}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </span>
          ) : (
            <span>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setError(null);
                }}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Create one
              </button>
            </span>
          )}
        </div>

        {/* Device Privacy Note */}
        <div className="flex items-center gap-2 pt-1 text-[11px] text-on-surface-variant opacity-80 justify-center">
          <ShieldCheck className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
          <span>Stored privately on this device. Zero cloud snooping.</span>
        </div>
      </form>

      {/* 1-Click Guest Access */}
      <div className="flex flex-col items-center gap-1 pb-4">
        <button
          type="button"
          onClick={handleQuickDemo}
          className="text-xs text-on-surface-variant hover:text-primary font-semibold transition cursor-pointer"
        >
          Skip & enter as Guest →
        </button>
      </div>
    </div>
  );
};
