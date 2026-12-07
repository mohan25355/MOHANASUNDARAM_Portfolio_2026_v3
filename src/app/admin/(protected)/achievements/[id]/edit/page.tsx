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
  Eye,
  ExternalLink,
  Trash2,
  Image as ImageIcon,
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
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCert, setIsUploadingCert] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [activeTab, setActiveTab] = useState<
    'overview' | 'story' | 'media' | 'certificate' | 'homepage' | 'publishing'
  >('overview');

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setLoadError('');
      try {
        const [achRes, projRes] = await Promise.all([
          fetch('/api/admin/achievements', { cache: 'no-store' }),
          fetch('/api/admin/projects', { cache: 'no-store' }),
        ]);

        if (achRes.status === 401 || projRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!achRes.ok) {
          throw new Error(`Failed to load achievements (HTTP ${achRes.status})`);
        }

        const achData = await achRes.json();
        const projData = projRes.ok ? await projRes.json() : { projects: [] };

        const achList: Achievement[] = achData.achievements || [];
        const target = achList.find((a) => a.id === params.id || a.slug === params.id) || null;

        setAllProjects(projData.projects || []);
        setAchievement(target);
      } catch (err: any) {
        setLoadError(err?.message || 'Unable to load achievement data.');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [params.id, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] flex items-center justify-center p-6 font-mono text-xs text-neutral-500">
        Loading Achievement CMS Editor...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs space-y-4">
        <p className="text-red-600 font-bold">{loadError}</p>
        <Link href="/admin?tab=achievements" className="text-black underline font-bold block">
          ← Back to Achievements CMS
        </Link>
      </div>
    );
  }

  if (!achievement) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs">
        <p className="text-red-600 mb-4 font-bold">Achievement not found: {params.id}</p>
        <Link href="/admin?tab=achievements" className="text-black underline font-bold">
          ← Back to Achievements CMS
        </Link>
      </div>
    );
  }

  const handleChange = (field: keyof Achievement, value: any) => {
    setAchievement((prev) => (prev ? { ...prev, [field]: value } : null));
    setSaveStatus('unsaved');
  };

  const handleSave = async () => {
    if (!achievement) return;
    if (!achievement.title?.trim()) {
      setSaveStatus('error');
      setStatusMsg('Achievement title is required.');
      return;
    }
    if (!achievement.slug?.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(achievement.slug.trim())) {
      setSaveStatus('error');
      setStatusMsg('Slug must contain lowercase letters, numbers, and hyphens only.');
      return;
    }

    setIsSaving(true);
    setSaveStatus('saving');
    setStatusMsg('');

    try {
      const res = await fetch('/api/admin/achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievement }),
      });

      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resData.error || 'Failed to save achievement');
      }

      if (resData.achievement) {
        setAchievement(resData.achievement);
      }

      setIsSaving(false);
      setSaveStatus('saved');
      setStatusMsg(`✓ Saved at ${new Date().toLocaleTimeString()}`);
      router.refresh();
    } catch (err: any) {
      setIsSaving(false);
      setSaveStatus('error');
      setStatusMsg(`Save failed: ${err.message || err}`);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    setStatusMsg('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entityType', 'achievement');
      formData.append('entityId', achievement.id);
      formData.append('mediaType', 'cover');

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      });

      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resData.error || 'Cover upload failed');
      }

      setAchievement((prev) =>
        prev
          ? {
              ...prev,
              coverImage: resData.media.url,
              coverImageUrl: resData.media.url,
              coverImageFileId: resData.media.id,
            }
          : null
      );
      setSaveStatus('saved');
      setStatusMsg('✓ Cover image uploaded to GridFS!');
    } catch (err: any) {
      setSaveStatus('error');
      setStatusMsg(`Cover upload error: ${err.message}`);
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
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

      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resData.error || 'Certificate upload failed');
      }

      setAchievement((prev) =>
        prev
          ? {
              ...prev,
              certificateUrl: resData.media.url,
              certificateFileId: resData.media.id,
            }
          : null
      );
      setSaveStatus('saved');
      setStatusMsg('✓ Certificate uploaded to GridFS!');
    } catch (err: any) {
      setSaveStatus('error');
      setStatusMsg(`Certificate upload error: ${err.message}`);
    } finally {
      setIsUploadingCert(false);
      e.target.value = '';
    }
  };

  const coverUrl = achievement.coverImageUrl || achievement.coverImage;

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex flex-col select-none">
      {/* Top Fixed Control Bar */}
      <header className="bg-[#090909] text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            href="/admin?tab=achievements"
            className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Achievements CMS</span>
          </Link>
          <div className="h-4 w-px bg-white/20 hidden sm:block" />
          <h1 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-2 truncate">
            <span>Edit Achievement:</span>
            <span className="text-neutral-300 font-mono font-normal truncate">{achievement.title}</span>
          </h1>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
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

          {saveStatus === 'error' && (
            <span className="text-xs font-mono text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{statusMsg}</span>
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
            className="px-5 py-1.5 bg-white text-black rounded text-xs font-mono font-bold uppercase hover:bg-neutral-200 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'SAVE ACHIEVEMENT'}</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 flex flex-col md:flex-row gap-8">
        {/* Left Tabs */}
        <aside className="w-full md:w-56 shrink-0 space-y-1 bg-white p-4 rounded-xl border border-black/10 shadow-2xs h-fit md:sticky md:top-20">
          <span className="text-[10px] font-mono font-bold uppercase text-neutral-400 block px-3 mb-2">
            ACHIEVEMENT SECTIONS
          </span>
          {[
            { id: 'overview', label: 'Overview & Details' },
            { id: 'story', label: 'Event Memory & Narrative' },
            { id: 'media', label: 'Cover Image' },
            { id: 'certificate', label: 'Certificate & Credential' },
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
        <main className="flex-1 bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Achievement Overview
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Achievement / Award Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={achievement.title || ''}
                    onChange={(e) => handleChange('title', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={achievement.slug || ''}
                    onChange={(e) => handleChange('slug', e.target.value.toLowerCase())}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Category</label>
                  <select
                    value={achievement.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono bg-white"
                  >
                    <option value="Hackathons">Hackathons</option>
                    <option value="Awards">Awards</option>
                    <option value="Certificates">Certificates</option>
                    <option value="Patents">Patents</option>
                    <option value="Participation">Participation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Event Name
                  </label>
                  <input
                    type="text"
                    value={achievement.eventName || ''}
                    onChange={(e) => handleChange('eventName', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Organizer
                  </label>
                  <input
                    type="text"
                    value={achievement.organizer || ''}
                    onChange={(e) => handleChange('organizer', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Result / Award Position
                  </label>
                  <input
                    type="text"
                    value={achievement.result || ''}
                    onChange={(e) => handleChange('result', e.target.value)}
                    placeholder="e.g. 2nd Prize"
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Year / Date
                  </label>
                  <input
                    type="text"
                    value={achievement.date || ''}
                    onChange={(e) => handleChange('date', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Team Name / Location
                  </label>
                  <input
                    type="text"
                    placeholder="Team EAGLE'S EYE"
                    value={achievement.teamName || achievement.location || ''}
                    onChange={(e) => handleChange('teamName', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Related Project
                </label>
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
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Event Story &amp; Hackathon Memory
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Event Memory &amp; Background Story
                </label>
                <textarea
                  rows={4}
                  value={achievement.eventMemory || ''}
                  onChange={(e) => handleChange('eventMemory', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  The Hackathon Challenge
                </label>
                <textarea
                  rows={3}
                  value={achievement.challengeNarrative || ''}
                  onChange={(e) => handleChange('challengeNarrative', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  What We Built
                </label>
                <textarea
                  rows={3}
                  value={achievement.whatWeBuilt || ''}
                  onChange={(e) => handleChange('whatWeBuilt', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    My Specific Contribution
                  </label>
                  <textarea
                    rows={3}
                    value={achievement.myContribution || ''}
                    onChange={(e) => handleChange('myContribution', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Key Learnings
                  </label>
                  <textarea
                    rows={3}
                    value={achievement.learnings || ''}
                    onChange={(e) => handleChange('learnings', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* COVER IMAGE TAB */}
          {activeTab === 'media' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Achievement Cover Image (GridFS)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-[#F9F9F8] border border-black/10 rounded-xl p-6">
                <div className="sm:col-span-5">
                  <div className="relative w-full aspect-[16/10] bg-neutral-200 border border-black/15 rounded-lg overflow-hidden flex items-center justify-center">
                    {coverUrl ? (
                      <img src={coverUrl} alt={achievement.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-4">
                        <ImageIcon className="w-8 h-8 text-neutral-400 mx-auto mb-1" />
                        <span className="text-[10px] font-mono text-neutral-500 uppercase block">
                          No Cover Image Uploaded
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <label className="block border-2 border-dashed border-black/20 hover:border-black/50 bg-white p-5 rounded-lg text-center cursor-pointer transition-colors">
                    <Upload className="w-5 h-5 text-neutral-600 mx-auto mb-1" />
                    <span className="text-xs font-mono font-bold text-neutral-900 block">
                      {isUploadingCover ? 'Uploading...' : coverUrl ? 'Replace Cover Image' : 'Upload Cover Image'}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500 block mt-0.5">
                      JPG, PNG, WebP or AVIF (Max 8 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleCoverUpload}
                      disabled={isUploadingCover}
                      className="hidden"
                    />
                  </label>

                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        handleChange('coverImage', '');
                        handleChange('coverImageUrl', '');
                        handleChange('coverImageFileId', '');
                      }}
                      className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Cover Image (Save to Persist)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CERTIFICATE TAB */}
          {activeTab === 'certificate' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Certificate &amp; Verification Document
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Credential ID
                  </label>
                  <input
                    type="text"
                    value={achievement.credentialId || ''}
                    onChange={(e) => handleChange('credentialId', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Verification URL
                  </label>
                  <input
                    type="url"
                    value={achievement.credentialUrl || ''}
                    onChange={(e) => handleChange('credentialUrl', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>

              <div className="p-6 bg-[#F9F9F8] border border-black/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase font-bold text-neutral-700">
                    Official Certificate File
                  </span>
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
                      {isUploadingCert
                        ? 'Uploading Certificate...'
                        : 'Upload Official Certificate (PDF, JPG, PNG, WebP)'}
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
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Homepage Display Overrides
              </h2>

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
                    <span className="text-xs font-mono text-neutral-500">
                      Include in Chapter 05 Dark Competition section
                    </span>
                  </div>
                </label>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Homepage Order
                  </label>
                  <input
                    type="number"
                    value={achievement.homepageOrder ?? achievement.sortOrder}
                    onChange={(e) => handleChange('homepageOrder', parseInt(e.target.value, 10) || 1)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* PUBLISHING TAB */}
          {activeTab === 'publishing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Publishing Status
              </h2>

              <label className="flex items-center gap-3 p-4 border border-black/15 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={achievement.published}
                  onChange={(e) => handleChange('published', e.target.checked)}
                  className="w-5 h-5 text-black rounded"
                />
                <div>
                  <span className="text-sm font-bold text-neutral-900 block">Published</span>
                  <span className="text-xs font-mono text-neutral-500">
                    Make accessible publicly on portfolio and XML sitemap
                  </span>
                </div>
              </label>

              <div className="pt-6 border-t border-black/10 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-8 py-3 bg-black text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-md disabled:opacity-50"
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
