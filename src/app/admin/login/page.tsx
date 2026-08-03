'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldAlert, Bug } from 'lucide-react';
import { loginAdminClient, logoutAdminClient, Stage1AuthError } from '@/lib/firebase/auth';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [devDebugInfo, setDevDebugInfo] = useState<{ stage: string; detail: string } | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setDevDebugInfo(null);

    try {
      // -------------------------------------------------------------
      // STAGE 1: Firebase Authentication (Client SDK)
      // -------------------------------------------------------------
      let authResult;
      try {
        authResult = await loginAdminClient(email, password);
      } catch (stage1Err: any) {
        if (stage1Err instanceof Stage1AuthError) {
          if (process.env.NODE_ENV !== 'production') {
            setDevDebugInfo({ stage: 'Stage 1 — Firebase Client Auth', detail: stage1Err.code });
          }
        }
        throw new Error('Authentication failed. Please check credentials.');
      }

      // -------------------------------------------------------------
      // STAGE 2: CMS Authorization & Session Cookie Creation (Server API)
      // -------------------------------------------------------------
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: authResult.idToken }),
      });

      const sessionData = await sessionRes.json();

      if (!sessionRes.ok) {
        await logoutAdminClient();

        if (process.env.NODE_ENV !== 'production' && sessionData.detail) {
          setDevDebugInfo({
            stage: 'Stage 2 — CMS Authorization / Session Creation',
            detail: sessionData.detail,
          });
        }

        throw new Error(sessionData.error || 'Unauthorized administrator account');
      }

      setIsLoading(false);
      router.push('/admin');
    } catch (err: any) {
      setIsLoading(false);
      setErrorMsg(err?.message || 'Authentication failed. Please check credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6 select-none">
      <div className="w-full max-w-md bg-[#121212] border border-white/10 rounded-2xl p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="w-12 h-12 rounded-full border border-white/20 bg-white text-black flex items-center justify-center font-mono font-bold text-base mb-4 shadow-sm">
            MB
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-white mb-1">
            PORTFOLIO CMS
          </h1>
          <p className="text-xs font-mono text-neutral-400">
            Authorized Owner Access — Mohanasundaram B
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-mono rounded-lg mb-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>

            {/* Development Mode Error Diagnostic Info (Hidden in Production) */}
            {process.env.NODE_ENV !== 'production' && devDebugInfo && (
              <div className="pt-2 border-t border-red-500/30 text-[11px] text-amber-300 font-mono flex items-start gap-1.5">
                <Bug className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">[DEV DEBUG]: {devDebugInfo.stage}</span>
                  <span className="text-neutral-300 font-normal block mt-0.5">
                    Failure Cause: <code className="bg-black/50 px-1 py-0.5 rounded text-amber-200">{devDebugInfo.detail}</code>
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-mono text-neutral-400 uppercase mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mohanasundaram25355@gmail.com"
              required
              className="w-full px-4 py-3 bg-[#1A1A1A] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-neutral-400 uppercase mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              required
              className="w-full px-4 py-3 bg-[#1A1A1A] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-white text-black font-mono text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2 shadow-md"
          >
            {isLoading ? (
              <span>Verifying Admin Authorization...</span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-white/10 text-center">
          <Link href="/" className="text-xs font-mono text-neutral-400 hover:text-white transition-colors">
            ← Return to Public Storytelling Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}
