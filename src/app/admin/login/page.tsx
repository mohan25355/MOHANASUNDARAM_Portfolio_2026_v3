'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldAlert, Eye, EyeOff, Lock } from 'lucide-react';
import {
  signInWithFirebaseForSession,
  logoutFirebaseClient,
  FirebaseLoginError,
} from '@/lib/firebase/auth';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const submittingRef = useRef(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current || isLoading) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);
    setErrorMsg('');

    try {
      // Stage 1: Authenticate with Firebase Web SDK (in-memory only, no persistent client tokens)
      const { idToken } = await signInWithFirebaseForSession(trimmedEmail, password);

      // Stage 2: Verify Firebase ID token server-side + enforce owner policy + mint HTTP-only cookie
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        await logoutFirebaseClient();
        if (res.status === 429) {
          setErrorMsg(
            data.error || 'Too many failed login attempts. Please try again later.'
          );
        } else if (res.status === 503) {
          setErrorMsg(
            data.code
              ? `Authentication service is temporarily unavailable (${data.code}).`
              : 'Authentication service is temporarily unavailable.'
          );
        } else if (res.status === 403) {
          setErrorMsg('Unauthorized administrator account.');
        } else if (res.status >= 500) {
          setErrorMsg('Unable to complete sign in right now. Please try again.');
        } else {
          setErrorMsg('Invalid credentials.');
        }
        setIsLoading(false);
        submittingRef.current = false;
        return;
      }

      setPassword('');
      router.replace('/admin');
      router.refresh();
    } catch (err: any) {
      await logoutFirebaseClient();
      if (err instanceof FirebaseLoginError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to complete sign in. Please try again.');
      }
      setIsLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#121212] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <Link
            href="/"
            aria-label="Return to portfolio homepage"
            className="w-12 h-12 rounded-full border border-white/20 bg-white text-black flex items-center justify-center font-mono font-bold text-base mb-4 shadow-sm hover:scale-105 transition-transform"
          >
            MB
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-white mb-1">
            PORTFOLIO CMS
          </h1>
          <p className="text-xs font-mono text-neutral-400 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-neutral-400" />
            <span>Authorized Owner Access</span>
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            aria-live="polite"
            className="p-3.5 bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-mono rounded-lg mb-6"
          >
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5" autoComplete="off" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-mono text-neutral-400 uppercase mb-2"
            >
              Email
            </label>
            <input
              id="admin-email"
              name="admin_email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Enter admin email"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              disabled={isLoading}
              maxLength={254}
              className="w-full px-4 py-3 bg-[#1A1A1A] border border-white/10 rounded-lg text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white transition-colors disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-mono text-neutral-400 uppercase mb-2"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                name="admin_password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Enter password"
                autoComplete="new-password"
                data-lpignore="true"
                data-1p-ignore="true"
                required
                disabled={isLoading}
                maxLength={256}
                className="w-full pl-4 pr-11 py-3 bg-[#1A1A1A] border border-white/10 rounded-lg text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white transition-colors disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLoading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 px-3.5 flex items-center justify-center text-neutral-400 hover:text-white focus:outline-none focus:text-white transition-colors disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-white text-black font-mono text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span>Verifying Credentials...</span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 text-center">
          <Link
            href="/"
            className="text-xs font-mono text-neutral-400 hover:text-white transition-colors"
          >
            ← Return to Public Storytelling Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}
