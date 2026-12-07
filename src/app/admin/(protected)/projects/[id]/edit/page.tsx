'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Eye,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { Project, Achievement, IntellectualPropertyRecord } from '@/types';
import { ProjectImageUploader } from '@/components/admin/ProjectImageUploader';

interface EditProjectPageProps {
  params: {
    id: string;
  };
}

export default function EditProjectPage({ params }: EditProjectPageProps) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [allIpRecords, setAllIpRecords] = useState<IntellectualPropertyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [galleryError, setGalleryError] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newTechValue, setNewTechValue] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [activeTab, setActiveTab] = useState<
    'general' | 'story' | 'role' | 'technical' | 'media' | 'results' | 'relationships' | 'homepage' | 'seo' | 'publishing'
  >('general');

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setLoadError('');
      try {
        const [projRes, achRes, ipRes] = await Promise.all([
          fetch('/api/admin/projects', { cache: 'no-store' }),
          fetch('/api/admin/achievements', { cache: 'no-store' }),
          fetch('/api/admin/intellectual-property', { cache: 'no-store' }),
        ]);

        if (projRes.status === 401 || achRes.status === 401 || ipRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!projRes.ok) {
          throw new Error(`Failed to load projects (HTTP ${projRes.status})`);
        }

        const projData = await projRes.json();
        const achData = achRes.ok ? await achRes.json() : { achievements: [] };
        const ipData = ipRes.ok ? await ipRes.json() : { ipRecords: [] };

        const projList: Project[] = projData.projects || [];
        const target = projList.find((p) => p.id === params.id || p.slug === params.id) || null;

        setAllAchievements(achData.achievements || []);
        setAllIpRecords(ipData.ipRecords || []);
        setProject(target);
      } catch (err: any) {
        setLoadError(err?.message || 'Unable to load project data from MongoDB.');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [params.id, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] flex items-center justify-center p-6 font-mono text-xs text-neutral-500">
        Loading Project CMS Editor...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs space-y-4">
        <p className="text-red-600 font-bold">{loadError}</p>
        <Link href="/admin?tab=projects" className="text-black underline font-bold block">
          ← Back to Projects CMS
        </Link>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs">
        <p className="text-red-600 mb-4 font-bold">Project not found: {params.id}</p>
        <Link href="/admin?tab=projects" className="text-black underline font-bold">
          ← Back to Projects CMS
        </Link>
      </div>
    );
  }

  const handleChange = (field: keyof Project, value: any) => {
    setProject((prev) => (prev ? { ...prev, [field]: value } : null));
    setSaveStatus('unsaved');
  };

  const validateProject = (p: Project): string | null => {
    if (!p.title?.trim()) return 'Project title is required.';
    if (!p.slug?.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug.trim())) {
      return 'URL slug must contain lowercase letters, numbers, and hyphens only.';
    }
    if (!p.shortDescription?.trim()) return 'Short description is required.';
    return null;
  };

  const handleSave = async () => {
    if (!project) return;
    const validationErr = validateProject(project);
    if (validationErr) {
      setSaveStatus('error');
      setStatusMsg(validationErr);
      return;
    }

    setIsSaving(true);
    setSaveStatus('saving');
    setStatusMsg('');

    try {
      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project }),
      });

      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resData.error || 'Failed to save project');
      }

      if (resData.project) {
        setProject(resData.project);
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

  const addTechTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean || !project) return;
    if (project.technologies.includes(clean)) return;
    handleChange('technologies', [...project.technologies, clean]);
    setNewTechValue('');
  };

  const removeTechTag = (tag: string) => {
    if (!project) return;
    handleChange('technologies', project.technologies.filter((t) => t !== tag));
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setGalleryError('');
    setIsUploadingGallery(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('entityType', 'project');
        formData.append('entityId', project.id);
        formData.append('mediaType', 'gallery');

        const res = await fetch('/api/admin/media/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }
        if (data?.media?.url) {
          uploadedUrls.push(data.media.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setProject((prev) =>
          prev ? { ...prev, gallery: [...(prev.gallery || []), ...uploadedUrls] } : null
        );
        setSaveStatus('saved');
        setStatusMsg(`✓ Uploaded ${uploadedUrls.length} gallery image(s) to GridFS`);
      }
    } catch (err: any) {
      setGalleryError(err?.message || 'Gallery upload failed.');
    } finally {
      setIsUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    const clean = newGalleryUrl.trim();
    if (!clean) return;
    handleChange('gallery', [...(project.gallery || []), clean]);
    setNewGalleryUrl('');
  };

  const handleRemoveGalleryImage = (idx: number) => {
    const next = (project.gallery || []).filter((_, i) => i !== idx);
    handleChange('gallery', next);
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex flex-col select-none">
      {/* Top Fixed Control Bar */}
      <header className="bg-[#090909] text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            href="/admin?tab=projects"
            className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Projects CMS</span>
          </Link>
          <div className="h-4 w-px bg-white/20 hidden sm:block" />
          <h1 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-2 truncate">
            <span>Edit Project:</span>
            <span className="text-neutral-300 font-mono font-normal truncate">{project.title}</span>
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
            href={`/projects/${project.slug}`}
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
            <span>{isSaving ? 'Saving...' : 'SAVE PROJECT'}</span>
          </button>
        </div>
      </header>

      {/* Editor Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 flex flex-col md:flex-row gap-8">
        {/* Left Navigation Tabs */}
        <aside className="w-full md:w-56 shrink-0 space-y-1 bg-white p-4 rounded-xl border border-black/10 shadow-2xs h-fit md:sticky md:top-20">
          <span className="text-[10px] font-mono font-bold uppercase text-neutral-400 block px-3 mb-2">
            EDITOR SECTIONS
          </span>
          {[
            { id: 'general', label: 'General & Links' },
            { id: 'story', label: 'Full Story & Narrative' },
            { id: 'role', label: 'My Role & Team' },
            { id: 'technical', label: 'Technical & Stack' },
            { id: 'media', label: 'Thumbnail & Gallery' },
            { id: 'results', label: 'Results & Learnings' },
            { id: 'relationships', label: 'Relationships' },
            { id: 'homepage', label: 'Homepage Settings' },
            { id: 'seo', label: 'SEO & Metadata' },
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

        {/* Right Editor Tab Panes */}
        <main className="flex-1 bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
          {/* GENERAL TAB */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                General Overview &amp; Repository Links
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={project.title || ''}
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
                    value={project.slug || ''}
                    onChange={(e) => handleChange('slug', e.target.value.toLowerCase())}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Category</label>
                  <select
                    value={project.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono bg-white"
                  >
                    <option value="AI / ML">AI / ML</option>
                    <option value="Web Development">Web Development</option>
                    <option value="IoT">IoT</option>
                    <option value="Mobile">Mobile</option>
                    <option value="Research">Research</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Development Status
                  </label>
                  <select
                    value={project.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono bg-white"
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Development">In Development</option>
                    <option value="Prototype">Prototype</option>
                    <option value="Patent Published">Patent Published</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Year / Timeline
                  </label>
                  <input
                    type="text"
                    value={project.year || ''}
                    onChange={(e) => handleChange('year', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Sort Order</label>
                  <input
                    type="number"
                    value={project.sortOrder ?? 1}
                    onChange={(e) => handleChange('sortOrder', parseInt(e.target.value, 10) || 1)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    GitHub URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={project.githubUrl || ''}
                    onChange={(e) => handleChange('githubUrl', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={project.liveDemoUrl || ''}
                    onChange={(e) => handleChange('liveDemoUrl', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Short Description *
                </label>
                <textarea
                  rows={3}
                  value={project.shortDescription || ''}
                  onChange={(e) => handleChange('shortDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Full Description (Detailed Case Study Summary)
                </label>
                <textarea
                  rows={5}
                  placeholder="Comprehensive project explanation shown on the public project detail page..."
                  value={project.fullDescription || ''}
                  onChange={(e) => handleChange('fullDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* STORY TAB */}
          {activeTab === 'story' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Project Story &amp; Narrative
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  01. The Problem
                </label>
                <textarea
                  rows={4}
                  value={project.problem || ''}
                  onChange={(e) => handleChange('problem', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  02. The Idea &amp; Approach
                </label>
                <textarea
                  rows={4}
                  value={project.idea || ''}
                  onChange={(e) => handleChange('idea', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  03. The Engineering Solution
                </label>
                <textarea
                  rows={4}
                  value={project.solution || ''}
                  onChange={(e) => handleChange('solution', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* ROLE & TEAM TAB */}
          {activeTab === 'role' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                My Role, Team &amp; Specific Contributions
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">My Role</label>
                  <input
                    type="text"
                    value={project.role || ''}
                    onChange={(e) => handleChange('role', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Team / Solo Build
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Solo Build or Team EAGLE'S EYE"
                    value={project.team || ''}
                    onChange={(e) => handleChange('team', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  My Specific Engineering Contribution
                </label>
                <textarea
                  rows={5}
                  value={project.myContribution || ''}
                  onChange={(e) => handleChange('myContribution', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TECHNICAL TAB */}
          {activeTab === 'technical' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Technical Architecture &amp; Technology Stack
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  System Architecture / Data Pipeline
                </label>
                <textarea
                  rows={3}
                  value={project.architectureWorkflow || ''}
                  onChange={(e) => handleChange('architectureWorkflow', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-xs font-mono bg-neutral-900 text-white leading-loose"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Technology Stack Chips
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1 bg-[#F7F7F5] border border-black/15 rounded-md text-xs font-mono flex items-center gap-2"
                    >
                      <span>{tech}</span>
                      <button
                        type="button"
                        onClick={() => removeTechTag(tech)}
                        className="text-neutral-400 hover:text-red-600 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTechValue}
                    onChange={(e) => setNewTechValue(e.target.value)}
                    placeholder="Add technology (e.g. Next.js, TypeScript, Python)"
                    className="px-3 py-1.5 border border-black/15 rounded text-xs font-mono flex-1"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTechTag(newTechValue);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => addTechTag(newTechValue)}
                    className="px-4 py-1.5 bg-black text-white text-xs font-mono font-bold uppercase rounded"
                  >
                    + Add Tech
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Technical Challenges
                  </label>
                  <textarea
                    rows={4}
                    value={project.challenges || ''}
                    onChange={(e) => handleChange('challenges', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Solution Process &amp; Resolution
                  </label>
                  <textarea
                    rows={4}
                    value={project.solutionProcess || ''}
                    onChange={(e) => handleChange('solutionProcess', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* MEDIA TAB (THUMBNAIL + GALLERY) */}
          {activeTab === 'media' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3 mb-4">
                  Project Thumbnail (Cover Image)
                </h2>
                <ProjectImageUploader
                  project={project}
                  onUpdateSuccess={(updated) => {
                    setProject(updated);
                    setSaveStatus('saved');
                  }}
                />
              </div>

              <div className="pt-6 border-t border-black/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-950">
                      Project Gallery Images ({(project.gallery || []).length})
                    </h3>
                    <p className="text-xs font-mono text-neutral-500">
                      Upload multiple screenshots to MongoDB GridFS or append image URLs. Remember to save project after removing images.
                    </p>
                  </div>

                  <label className="px-4 py-2 bg-black text-white rounded text-xs font-mono font-bold uppercase cursor-pointer hover:bg-neutral-800 inline-flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingGallery ? 'Uploading...' : 'Upload Gallery Images'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleGalleryUpload}
                      disabled={isUploadingGallery}
                      className="hidden"
                    />
                  </label>
                </div>

                {galleryError && (
                  <div className="p-3 bg-red-100 border border-red-300 text-red-900 text-xs font-mono rounded-lg">
                    {galleryError}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder="Or paste gallery image URL (/api/media/... or https://...)"
                    className="flex-1 px-3 py-2 border border-black/15 rounded text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddGalleryUrl}
                    className="px-4 py-2 border border-black/20 rounded text-xs font-mono font-bold uppercase hover:bg-neutral-100 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add URL</span>
                  </button>
                </div>

                {(project.gallery || []).length === 0 ? (
                  <div className="p-8 bg-[#F9F9F8] border border-dashed border-black/15 rounded-xl text-center text-xs font-mono text-neutral-500">
                    No gallery images attached yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(project.gallery || []).map((imgUrl, idx) => (
                      <div key={`${imgUrl}-${idx}`} className="bg-[#F9F9F8] border border-black/10 rounded-lg overflow-hidden">
                        <div className="aspect-[16/10] bg-neutral-200 relative flex items-center justify-center">
                          <img
                            src={imgUrl}
                            alt={`${project.title} screenshot ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                          <ImageIcon className="w-6 h-6 text-neutral-400 absolute pointer-events-none -z-0" />
                        </div>
                        <div className="p-2.5 flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="truncate text-neutral-600">{imgUrl}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryImage(idx)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded shrink-0"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* RESULTS TAB */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Results &amp; Key Engineering Learnings
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Outcome &amp; Results
                </label>
                <textarea
                  rows={3}
                  value={project.outcome || ''}
                  onChange={(e) => handleChange('outcome', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Key Engineering Learnings
                </label>
                <textarea
                  rows={3}
                  value={project.learnings || ''}
                  onChange={(e) => handleChange('learnings', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>
            </div>
          )}

          {/* RELATIONSHIPS TAB */}
          {activeTab === 'relationships' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Associated Achievements &amp; IP Records
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Associated Achievements
                </label>
                <div className="space-y-2">
                  {allAchievements.map((ach) => {
                    const isSelected = (project.associatedAchievementIds || []).includes(ach.id);
                    return (
                      <label
                        key={ach.id}
                        className="flex items-center gap-3 p-3 border border-black/10 rounded-lg cursor-pointer hover:bg-neutral-50"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            const current = project.associatedAchievementIds || [];
                            if (e.target.checked) {
                              handleChange('associatedAchievementIds', [...current, ach.id]);
                            } else {
                              handleChange(
                                'associatedAchievementIds',
                                current.filter((id) => id !== ach.id)
                              );
                            }
                          }}
                          className="w-4 h-4 text-black rounded"
                        />
                        <div>
                          <span className="text-sm font-bold text-neutral-900 block">{ach.title}</span>
                          <span className="text-xs font-mono text-neutral-500">
                            {ach.organizer} • {ach.result}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {allIpRecords.length > 0 && (
                <div className="pt-4 border-t border-black/10">
                  <span className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Linked Intellectual Property Records (Managed in IP CMS)
                  </span>
                  <div className="space-y-2">
                    {allIpRecords
                      .filter((ip) => ip.relatedProjectId === project.id)
                      .map((ip) => (
                        <div key={ip.id} className="p-3 bg-[#F7F7F5] border border-black/10 rounded-lg text-xs font-mono">
                          <span className="font-bold text-neutral-900 block">{ip.title}</span>
                          <span className="text-neutral-500">
                            {ip.type} • {ip.applicationNumber || ip.designNumber}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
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
                    checked={project.showOnHomepage !== false}
                    onChange={(e) => handleChange('showOnHomepage', e.target.checked)}
                    className="w-5 h-5 text-black rounded"
                  />
                  <div>
                    <span className="text-sm font-bold text-neutral-900 block">Show on Homepage</span>
                    <span className="text-xs font-mono text-neutral-500">Include in Chapter 04 Projects section</span>
                  </div>
                </label>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Homepage Order
                  </label>
                  <input
                    type="number"
                    value={project.homepageOrder ?? project.sortOrder}
                    onChange={(e) => handleChange('homepageOrder', parseInt(e.target.value, 10) || 1)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Homepage Short Title
                  </label>
                  <input
                    type="text"
                    value={project.homepageShortTitle || ''}
                    placeholder={project.title}
                    onChange={(e) => handleChange('homepageShortTitle', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                    Homepage Badge
                  </label>
                  <input
                    type="text"
                    value={project.homepageBadge || ''}
                    placeholder={project.status}
                    onChange={(e) => handleChange('homepageBadge', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Homepage Description
                </label>
                <textarea
                  rows={3}
                  value={project.homepageDescription || ''}
                  placeholder={project.shortDescription}
                  onChange={(e) => handleChange('homepageDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>
            </div>
          )}

          {/* SEO TAB */}
          {activeTab === 'seo' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                SEO &amp; Search Metadata
              </h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  SEO Title (Optional Override — Recommended &lt; 65 characters)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={project.seoTitle || ''}
                  placeholder={`${project.title} — Case Study | Mohanasundaram B`}
                  onChange={(e) => handleChange('seoTitle', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  SEO Meta Description (Recommended 120–160 characters)
                </label>
                <textarea
                  rows={3}
                  maxLength={320}
                  value={project.seoDescription || ''}
                  placeholder={project.shortDescription}
                  onChange={(e) => handleChange('seoDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                  Cover Image Alt Text
                </label>
                <input
                  type="text"
                  value={project.coverImageAlt || ''}
                  placeholder={`${project.title} built by Mohanasundaram B`}
                  onChange={(e) => handleChange('coverImageAlt', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>
            </div>
          )}

          {/* PUBLISHING TAB */}
          {activeTab === 'publishing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">
                Publishing Status &amp; Visibility
              </h2>

              <div className="space-y-4">
                <label className="flex items-center gap-3 p-4 border border-black/15 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.published}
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

                <label className="flex items-center gap-3 p-4 border border-black/15 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.featured}
                    onChange={(e) => handleChange('featured', e.target.checked)}
                    className="w-5 h-5 text-black rounded"
                  />
                  <div>
                    <span className="text-sm font-bold text-neutral-900 block">Featured Project</span>
                    <span className="text-xs font-mono text-neutral-500">Highlight in featured project listings</span>
                  </div>
                </label>
              </div>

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
