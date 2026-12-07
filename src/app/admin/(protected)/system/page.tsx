'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  FolderGit2,
  Award,
  Sparkles,
  ShieldCheck,
  Database,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Eye,
  FileCheck,
} from 'lucide-react';

interface SystemStatusData {
  sessionAuth: { connected: boolean; label: string; message?: string };
  rateLimiter: { connected: boolean; label: string; message?: string };
  adminSdk: { connected: boolean; label: string };
  realtimeDatabase: { connected: boolean; label: string; message?: string };
  mongoDbAtlas: { connected: boolean; label: string; message?: string };
  gridFsBucket: { connected: boolean; label: string; message?: string };
  firebaseStorage: { connected: boolean; label: string; message?: string };
}

export default function AdminSystemStatusPage() {
  const [status, setStatus] = useState<SystemStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isTestingStorage, setIsTestingStorage] = useState(false);
  const [storageTestResult, setStorageTestResult] = useState<any>(null);
  const [seedResult, setSeedResult] = useState<{ success: boolean; message: string; created?: number; preserved?: number } | null>(null);

  const fetchSystemStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/system/status');
      const data = await res.json();
      if (data.success) {
        setStatus(data.status);
      }
    } catch (err) {
      // Failed to load status
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemStatus();
  }, []);

  const handleTestMediaStorage = async () => {
    setIsTestingStorage(true);
    setStorageTestResult(null);
    try {
      const res = await fetch('/api/admin/system/test-storage', { method: 'POST' });
      const data = await res.json();
      setStorageTestResult(data);
    } catch (err: any) {
      setStorageTestResult({
        success: false,
        error: err.message || 'GridFS storage test failed',
      });
    } finally {
      setIsTestingStorage(false);
      fetchSystemStatus();
    }
  };

  const handleRunSeed = async (force = false) => {
    if (force && !confirm('WARNING: Force re-seeding will overwrite default system templates. Continue?')) {
      return;
    }

    setIsSeeding(true);
    setSeedResult(null);

    try {
      const res = await fetch('/api/admin/database/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      });
      const data = await res.json();
      setSeedResult(data);
    } catch (err: any) {
      setSeedResult({
        success: false,
        message: `Seeding error: ${err.message || err}`,
      });
    } finally {
      setIsSeeding(false);
      fetchSystemStatus();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex select-none">
      {/* Sidebar */}
      <aside className="w-64 bg-[#090909] text-white flex flex-col justify-between p-6 shrink-0 hidden md:flex">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/10">
            <div className="w-9 h-9 rounded-full bg-white text-black font-mono font-bold flex items-center justify-center text-sm shadow-sm">
              MB
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">SYSTEM STATUS</h2>
              <span className="text-[10px] font-mono text-neutral-400 uppercase">Health &amp; Diagnostics</span>
            </div>
          </div>

          <nav className="space-y-1">
            <Link
              href="/admin"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview</span>
            </Link>
            <Link
              href="/admin/homepage"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Homepage Manager</span>
            </Link>
            <Link
              href="/admin/system"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-white text-black transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>System Health</span>
            </Link>
          </nav>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between">
          <Link href="/" target="_blank" className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Site ↗</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-black/10 gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-950 uppercase tracking-tight">
              PORTFOLIO SYSTEM HEALTH &amp; DIAGNOSTICS
            </h1>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Verify Firebase Auth, RTDB Content CMS &amp; MongoDB Atlas GridFS Media Bucket
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleTestMediaStorage}
              disabled={isTestingStorage}
              className="px-4 py-2 border border-black/20 text-neutral-900 bg-white rounded-md text-xs font-mono font-bold uppercase hover:bg-neutral-50 flex items-center gap-1.5 shadow-2xs"
            >
              <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isTestingStorage ? 'Testing...' : 'TEST MEDIA STORAGE'}</span>
            </button>

            <button
              onClick={fetchSystemStatus}
              disabled={isLoading}
              className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-800 flex items-center gap-1.5 shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>RUN SYSTEM CHECK</span>
            </button>
          </div>
        </div>

        {storageTestResult && (
          <div
            className={`p-4 rounded-xl border text-xs font-mono mb-6 flex items-start gap-3 ${
              storageTestResult.success ? 'bg-emerald-100 border-emerald-300 text-emerald-950' : 'bg-red-100 border-red-300 text-red-950'
            }`}
          >
            {storageTestResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-bold block text-sm mb-1">
                {storageTestResult.success ? 'GridFS Media Storage Test Successful' : 'GridFS Storage Test Error'}
              </span>
              <p>{storageTestResult.message || storageTestResult.error}</p>
              {storageTestResult.results && (
                <div className="mt-2 pt-2 border-t border-black/10 flex flex-wrap gap-4 text-[11px]">
                  <span>MongoDB Atlas: <strong>{storageTestResult.results.mongoDbAtlas ? '✓ Connected' : '✕ Failed'}</strong></span>
                  <span>GridFS Write: <strong>{storageTestResult.results.gridFsWrite ? '✓ Success' : '✕ Failed'}</strong></span>
                  <span>GridFS Read: <strong>{storageTestResult.results.gridFsRead ? '✓ Success' : '✕ Failed'}</strong></span>
                  <span>GridFS Delete: <strong>{storageTestResult.results.gridFsDelete ? '✓ Success' : '✕ Failed'}</strong></span>
                </div>
              )}
            </div>
          </div>
        )}

        {seedResult && (
          <div
            className={`p-4 rounded-xl border text-xs font-mono mb-8 flex items-start gap-3 ${
              seedResult.success
                ? seedResult.created && seedResult.created > 0
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-950'
                  : 'bg-amber-100 border-amber-300 text-amber-950'
                : 'bg-red-100 border-red-300 text-red-950'
            }`}
          >
            {seedResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-bold block text-sm mb-1">
                {seedResult.success ? 'Database Initialization Status' : 'Database Seeding Error'}
              </span>
              <p>{seedResult.message}</p>
              {seedResult.created !== undefined && (
                <div className="mt-2 pt-2 border-t border-black/10 flex gap-4 text-[11px]">
                  <span>Created: <strong>{seedResult.created}</strong></span>
                  <span>Preserved: <strong>{seedResult.preserved}</strong></span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* System Diagnostic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">Session Authentication</span>
              {status?.sessionAuth?.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">ACTIVE</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Offline</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">Standalone Admin Session</h3>
            <p className="text-xs text-neutral-500 font-mono">{status?.sessionAuth?.message || 'Checking session status...'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">Rate Limiting</span>
              {status?.rateLimiter?.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">PROTECTED</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Check URI</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">Brute-Force Protection</h3>
            <p className="text-xs text-neutral-500 font-mono">{status?.rateLimiter?.message || 'Checking rate limiter...'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">Firebase Admin SDK</span>
              {status?.adminSdk?.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">CONNECTED</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Unverified</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">Server Service Account (RTDB)</h3>
            <p className="text-xs text-neutral-500 font-mono">Secured via server-side private key credentials</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">Realtime Database</span>
              {status?.realtimeDatabase.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">CONNECTED</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Error</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">Content CMS Source of Truth</h3>
            <p className="text-xs text-neutral-500 font-mono">{status?.realtimeDatabase.message || 'Checking database connection...'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">MongoDB Atlas</span>
              {status?.mongoDbAtlas.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">CONNECTED</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Check URI</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">Media Database Cluster</h3>
            <p className="text-xs text-neutral-500 font-mono">{status?.mongoDbAtlas.message || 'Checking MongoDB connection...'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">GridFS Bucket</span>
              {status?.gridFsBucket.connected ? (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold rounded">CONNECTED</span>
              ) : (
                <span className="px-2.5 py-0.5 bg-red-100 text-red-800 text-[10px] font-mono font-bold rounded">Check Bucket</span>
              )}
            </div>
            <h3 className="text-base font-bold text-neutral-900">portfolioMedia GridFS</h3>
            <p className="text-xs text-neutral-500 font-mono">{status?.gridFsBucket.message || 'Checking GridFS bucket...'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase font-bold text-neutral-500">Firebase Storage</span>
              <span className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 text-[10px] font-mono font-bold rounded">NOT USED</span>
            </div>
            <h3 className="text-base font-bold text-neutral-900">Legacy Storage Engine</h3>
            <p className="text-xs text-neutral-500 font-mono">Migrated to MongoDB GridFS binary streaming</p>
          </div>
        </div>

        {/* Database Maintenance Actions */}
        <div className="bg-white rounded-xl border border-black/10 p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-lg font-bold text-neutral-950">Database Initialization &amp; Seeding</h3>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Initialize system default records safely on the server without overwriting existing CMS modifications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-black/10">
            <button
              onClick={() => handleRunSeed(false)}
              disabled={isSeeding}
              className="px-6 py-2.5 bg-black text-white text-xs font-mono font-bold uppercase rounded hover:bg-neutral-800 transition-colors flex items-center gap-2"
            >
              <Database className="w-4 h-4" />
              <span>{isSeeding ? 'Initializing...' : 'RUN IDEMPOTENT SEED'}</span>
            </button>

            <button
              onClick={() => handleRunSeed(true)}
              disabled={isSeeding}
              className="px-4 py-2.5 border border-red-300 text-red-700 bg-red-50 text-xs font-mono font-bold uppercase rounded hover:bg-red-100 transition-colors flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>Force Overwrite Defaults</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
