'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  Upload,
  Trash2,
  Eye,
  ExternalLink,
  Award,
  Layers,
  Sparkles,
  FileCheck,
} from 'lucide-react';
import { Achievement, Project } from '@/types';

interface EditAchievementPageProps {
  params: {
    id: string;
  };
}

export default function EditAchievementPage({ params }: EditAchievementPageProps) {
  const router = useRouter();
  const [achievement, setAchievement] = useState<Achievement | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCert, setIsUploadingCert] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'story' | 'media' | 'certificate' | 'homepage' | 'publishing'>('overview');

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      const [achRes, projRes] = await Promise.all([
        fetch('/api/admin/achievements'),
        fetch('/api/admin/projects'),
      ]);

      const achData = achRes.ok ? await achRes.json() : { achievements: [] };
      const projData = projRes.ok ? await projRes.json() : { projects: [] };

      const achList: Achievement[] = achData.achievements || [];
      const target = achList.find((a) => a.id === params.id || a.slug === params.id);
      const proj: Project[] = projData.projects || [];

      setAllProjects(proj);
      if (target) {
        setAchievement(target);
      }
      setIsLoading(false);
    }
    loadData();
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] flex items-center justify-center p-6 font-mono text-xs text-neutral-500">
        Loading Achievement CMS Editor...
      </div>
    );
  }

  if (!achievement) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs">
        <p className="text-red-600 mb-4 font-bold">Achievement not found: {params.id}</p>
        <Link href="/admin" className="text-black underline font-bold">← Back to Admin Dashboard</Link>
      </div>
    );
  }

  const handleChange = (field: keyof Achievement, value: any) => {
    setAchievement((prev) => (prev ? { ...prev, [field]: value } : null));
    setSaveStatus('unsaved');
  };

  const handleSave = async () => {
    if (!achievement) return;
    setIsSaving(true);
    setSaveStatus('saving');
    setStatusMsg('');

    try {
      const res = await fetch('/api/admin/achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievement }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save achievement');
      }

      const resData = await res.json();
      if (resData.achievement) {
        setAchievement(resData.achievement);
      }

      setIsSaving(false);
      setSaveStatus('saved');
      setStatusMsg(`✓ Saved at ${new Date().toLocaleTimeString()}`);
    } catch (err: any) {
      setIsSaving(false);
      setSaveStatus('error');
      setStatusMsg(`Save failed: ${err.message || err}`);
    }
  };

  const handleCertificateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCert(true);
    setStatusMsg('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entityType', 'achievement');
      formData.append('entityId', achievement.id);
      formData.append('mediaType', 'certificate');

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Certificate upload failed');
      }

      const resData = await res.json();
      handleChange('certificateUrl', resData.media.url);
      if (resData.media.id) {
        handleChange('certificateFileId', resData.media.id);
      }
      setIsUploadingCert(false);
      setStatusMsg('✓ Certificate uploaded to GridFS and saved successfully!');
    } catch (err: any) {
      setIsUploadingCert(false);
      setStatusMsg(`Certificate upload error: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex flex-col select-none">
      {/* Top Fixed Control Bar */}
      <header className="bg-[#090909] text-white px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </Link>
          <div className="h-4 w-px bg-white/20" />
          <h1 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-2">
            <span>Edit Achievement:</span>
            <span className="text-neutral-300 font-mono font-normal">{achievement.title}</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {saveStatus === 'saved' && (
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{statusMsg || 'Saved'}</span>
            </span>
          )}

          {saveStatus === 'unsaved' && (
            <span className="text-xs font-mono text-amber-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Unsaved changes</span>
            </span>
          )}

          <Link
            href={`/achievements/${achievement.slug}`}
            target="_blank"
            className="px-3 py-1.5 border border-white/20 text-neutral-300 rounded text-xs font-mono font-semibold hover:bg-white/10 flex items-center gap-1 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Public Preview ↗</span>
          </Link>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-1.5 bg-white text-black rounded text-xs font-mono font-bold uppercase hover:bg-neutral-200 transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'SAVE ACHIEVEMENT'}</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 flex flex-col md:flex-row gap-8">
        {/* Left Tabs */}
        <aside className="w-full md:w-56 shrink-0 space-y-1 bg-white p-4 rounded-xl border border-black/10 shadow-2xs h-fit sticky top-20">
          <span className="text-[10px] font-mono font-bold uppercase text-neutral-400 block px-3 mb-2">
            ACHIEVEMENT SECTIONS
          </span>
          {[
            { id: 'overview', label: 'Overview & Details' },
            { id: 'story', label: 'Event Memory & Narrative' },
            { id: 'certificate', label: 'Certificate & Document' },
            { id: 'homepage', label: 'Homepage Settings' },
            { id: 'publishing', label: 'Publishing Status' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full text-left px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-black text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </aside>

        {/* Right Editor Panes */}
        <main className="flex-1 bg-white rounded-xl border border-black/10 p-8 shadow-2xs space-y-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Achievement Overview</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Achievement / Award Title</label>
                  <input
                    type="text"
                    value={achievement.title || ''}
                    onChange={(e) => handleChange('title', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">URL Slug</label>
                  <input
                    type="text"
                    value={achievement.slug || ''}
                    onChange={(e) => handleChange('slug', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Event Name</label>
                  <input
                    type="text"
                    value={achievement.eventName || ''}
                    onChange={(e) => handleChange('eventName', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Organizer</label>
                  <input
                    type="text"
                    value={achievement.organizer || ''}
                    onChange={(e) => handleChange('organizer', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Result / Award Position</label>
                  <input
                    type="text"
                    value={achievement.result || ''}
                    onChange={(e) => handleChange('result', e.target.value)}
                    placeholder="e.g. 2nd Prize"
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Year / Date</label>
                  <input
                    type="text"
                    value={achievement.date || ''}
                    onChange={(e) => handleChange('date', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Related Project</label>
                <select
                  value={achievement.relatedProjectId || achievement.associatedProjectId || ''}
                  onChange={(e) => {
                    handleChange('relatedProjectId', e.target.value);
                    handleChange('associatedProjectId', e.target.value);
                  }}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono bg-white"
                >
                  <option value="">-- No Related Project --</option>
                  {allProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STORY TAB */}
          {activeTab === 'story' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Event Story &amp; Hackathon Memory</h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Event Memory &amp; Background Story</label>
                <textarea
                  rows={4}
                  value={achievement.eventMemory || ''}
                  onChange={(e) => handleChange('eventMemory', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">The Hackathon Challenge</label>
                <textarea
                  rows={3}
                  value={achievement.challengeNarrative || ''}
                  onChange={(e) => handleChange('challengeNarrative', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">What We Built</label>
                <textarea
                  rows={3}
                  value={achievement.whatWeBuilt || ''}
                  onChange={(e) => handleChange('whatWeBuilt', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>
            </div>
          )}

          {/* CERTIFICATE TAB */}
          {activeTab === 'certificate' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Certificate &amp; Verification Document</h2>

              <div className="p-6 bg-[#F9F9F8] border border-black/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase font-bold text-neutral-700">Official Certificate File</span>
                  {achievement.certificateUrl && (
                    <a
                      href={achievement.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono font-bold text-black underline flex items-center gap-1"
                    >
                      <span>VIEW CERTIFICATE ↗</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div>
                  <label className="block border-2 border-dashed border-black/20 bg-white p-6 rounded-lg text-center cursor-pointer hover:border-black/50 transition-colors">
                    <Upload className="w-6 h-6 text-neutral-600 mx-auto mb-2" />
                    <span className="text-xs font-mono font-bold text-neutral-900 block">
                      {isUploadingCert ? 'Uploading Certificate...' : 'Upload Official Certificate (PDF, JPG, PNG)'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      onChange={handleCertificateUpload}
                      disabled={isUploadingCert}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* HOMEPAGE TAB */}
          {activeTab === 'homepage' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Homepage Display Overrides</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <label className="flex items-center gap-3 p-4 border border-black/15 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={achievement.showOnHomepage !== false}
                    onChange={(e) => handleChange('showOnHomepage', e.target.checked)}
                    className="w-5 h-5 text-black rounded"
                  />
                  <div>
                    <span className="text-sm font-bold text-neutral-900 block">Show on Homepage</span>
                    <span className="text-xs font-mono text-neutral-500">Include in Chapter 05 Dark Competition section</span>
                  </div>
                </label>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Homepage Order</label>
                  <input
                    type="number"
                    value={achievement.homepageOrder ?? achievement.sortOrder}
                    onChange={(e) => handleChange('homepageOrder', parseInt(e.target.value) || 1)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* PUBLISHING TAB */}
          {activeTab === 'publishing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Publishing Status</h2>

              <label className="flex items-center gap-3 p-4 border border-black/15 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={achievement.published}
                  onChange={(e) => handleChange('published', e.target.checked)}
                  className="w-5 h-5 text-black rounded"
                />
                <div>
                  <span className="text-sm font-bold text-neutral-900 block">Published</span>
                  <span className="text-xs font-mono text-neutral-500">Make accessible publicly on portfolio and search engines</span>
                </div>
              </label>

              <div className="pt-6 border-t border-black/10 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-8 py-3 bg-black text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'SAVE ALL CHANGES'}</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
