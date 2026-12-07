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
  ExternalLink,
  Layers,
  Sparkles,
  Award,
  FileCheck,
  Globe,
  Tag,
  Cpu,
  Workflow,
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
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [activeTab, setActiveTab] = useState<
    'general' | 'story' | 'role' | 'technical' | 'hardware-ai' | 'media' | 'results' | 'relationships' | 'homepage' | 'seo' | 'publishing'
  >('general');

  // Load project and relationship data
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      const [projRes, achRes] = await Promise.all([
        fetch('/api/admin/projects'),
        fetch('/api/admin/achievements'),
      ]);

      const projData = projRes.ok ? await projRes.json() : { projects: [] };
      const achData = achRes.ok ? await achRes.json() : { achievements: [] };

      const projList: Project[] = projData.projects || [];
      const target = projList.find((p) => p.id === params.id || p.slug === params.id);
      const ach: Achievement[] = achData.achievements || [];

      setAllAchievements(ach);
      setAllIpRecords([]);

      if (target) {
        setProject(target);
      }
      setIsLoading(false);
    }
    loadData();
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] flex items-center justify-center p-6 font-mono text-xs text-neutral-500">
        Loading Project CMS Editor...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#F4F4F6] p-10 font-mono text-xs">
        <p className="text-red-600 mb-4 font-bold">Project not found: {params.id}</p>
        <Link href="/admin" className="text-black underline font-bold">← Back to Admin Dashboard</Link>
      </div>
    );
  }

  const handleChange = (field: keyof Project, value: any) => {
    setProject((prev) => (prev ? { ...prev, [field]: value } : null));
    setSaveStatus('unsaved');
  };

  const handleSave = async () => {
    if (!project) return;
    setIsSaving(true);
    setSaveStatus('saving');
    setStatusMsg('');

    try {
      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to save project');
      }

      const resData = await res.json();
      if (resData.project) {
        setProject(resData.project);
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

  const addTechTag = (tag: string) => {
    if (!tag.trim() || !project) return;
    if (project.technologies.includes(tag.trim())) return;
    handleChange('technologies', [...project.technologies, tag.trim()]);
  };

  const removeTechTag = (tag: string) => {
    if (!project) return;
    handleChange('technologies', project.technologies.filter((t) => t !== tag));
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
            <span>Edit Project:</span>
            <span className="text-neutral-300 font-mono font-normal">{project.title}</span>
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
            className="px-5 py-1.5 bg-white text-black rounded text-xs font-mono font-bold uppercase hover:bg-neutral-200 transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'SAVE PROJECT'}</span>
          </button>
        </div>
      </header>

      {/* Editor Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 flex flex-col md:flex-row gap-8">
        {/* Left Navigation Tabs */}
        <aside className="w-full md:w-56 shrink-0 space-y-1 bg-white p-4 rounded-xl border border-black/10 shadow-2xs h-fit sticky top-20">
          <span className="text-[10px] font-mono font-bold uppercase text-neutral-400 block px-3 mb-2">
            EDITOR SECTIONS
          </span>
          {[
            { id: 'general', label: 'General' },
            { id: 'story', label: 'Story & Narrative' },
            { id: 'role', label: 'My Role & Team' },
            { id: 'technical', label: 'Technical & Stack' },
            { id: 'hardware-ai', label: 'Hardware / AI' },
            { id: 'media', label: 'Media & Cover' },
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
        <main className="flex-1 bg-white rounded-xl border border-black/10 p-8 shadow-2xs space-y-6">
          {/* GENERAL TAB */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">General Overview</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Project Title</label>
                  <input
                    type="text"
                    value={project.title || ''}
                    onChange={(e) => handleChange('title', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">URL Slug</label>
                  <input
                    type="text"
                    value={project.slug || ''}
                    onChange={(e) => handleChange('slug', e.target.value)}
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
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Development Status</label>
                  <select
                    value={project.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono bg-white"
                  >
                    <option value="Patent Published">Patent Published</option>
                    <option value="Completed">Completed</option>
                    <option value="In Development">In Development</option>
                    <option value="Prototype">Prototype</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Year / Timeline</label>
                  <input
                    type="text"
                    value={project.year || ''}
                    onChange={(e) => handleChange('year', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">My Role</label>
                  <input
                    type="text"
                    value={project.role || ''}
                    onChange={(e) => handleChange('role', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Short Description</label>
                <textarea
                  rows={3}
                  value={project.shortDescription || ''}
                  onChange={(e) => handleChange('shortDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* STORY TAB */}
          {activeTab === 'story' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Project Story &amp; Narrative</h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">01. The Problem</label>
                <textarea
                  rows={4}
                  value={project.problem || ''}
                  onChange={(e) => handleChange('problem', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">02. The Idea &amp; Approach</label>
                <textarea
                  rows={4}
                  value={project.idea || ''}
                  onChange={(e) => handleChange('idea', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">03. The Engineering Solution</label>
                <textarea
                  rows={4}
                  value={project.solution || ''}
                  onChange={(e) => handleChange('solution', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TECHNICAL TAB */}
          {activeTab === 'technical' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Technical Architecture &amp; Technology Stack</h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">System Architecture / Data Pipeline</label>
                <textarea
                  rows={3}
                  value={project.architectureWorkflow || ''}
                  onChange={(e) => handleChange('architectureWorkflow', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-xs font-mono bg-neutral-900 text-white leading-loose"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Technology Stack Chips</label>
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
                    id="new-tech-input"
                    placeholder="Add technology (e.g. OpenCV, Next.js)"
                    className="px-3 py-1.5 border border-black/15 rounded text-xs font-mono flex-1"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTechTag((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('new-tech-input') as HTMLInputElement;
                      if (el && el.value) {
                        addTechTag(el.value);
                        el.value = '';
                      }
                    }}
                    className="px-4 py-1.5 bg-black text-white text-xs font-mono font-bold uppercase rounded"
                  >
                    + Add Tech
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Technical Challenges</label>
                  <textarea
                    rows={4}
                    value={project.challenges || ''}
                    onChange={(e) => handleChange('challenges', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Solution Process &amp; Resolution</label>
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

          {/* MEDIA TAB */}
          {activeTab === 'media' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Project Media &amp; Cover Image</h2>

              <ProjectImageUploader
                project={project}
                onUpdateSuccess={(updated) => {
                  setProject(updated);
                  setSaveStatus('saved');
                }}
              />
            </div>
          )}

          {/* RESULTS TAB */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Results &amp; Key Engineering Learnings</h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Outcome &amp; Results</label>
                <textarea
                  rows={3}
                  value={project.outcome || ''}
                  onChange={(e) => handleChange('outcome', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Key Engineering Learnings</label>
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
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Associated Achievements &amp; IP Records</h2>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Associated Achievements</label>
                <div className="space-y-2">
                  {allAchievements.map((ach) => {
                    const isSelected = (project.associatedAchievementIds || []).includes(ach.id);
                    return (
                      <label key={ach.id} className="flex items-center gap-3 p-3 border border-black/10 rounded-lg cursor-pointer hover:bg-neutral-50">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            const current = project.associatedAchievementIds || [];
                            if (e.target.checked) {
                              handleChange('associatedAchievementIds', [...current, ach.id]);
                            } else {
                              handleChange('associatedAchievementIds', current.filter((id) => id !== ach.id));
                            }
                          }}
                          className="w-4 h-4 text-black rounded"
                        />
                        <div>
                          <span className="text-sm font-bold text-neutral-900 block">{ach.title}</span>
                          <span className="text-xs font-mono text-neutral-500">{ach.organizer} • {ach.result}</span>
                        </div>
                      </label>
                    );
                  })}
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
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Homepage Order</label>
                  <input
                    type="number"
                    value={project.homepageOrder ?? project.sortOrder}
                    onChange={(e) => handleChange('homepageOrder', parseInt(e.target.value) || 1)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Homepage Short Title</label>
                  <input
                    type="text"
                    value={project.homepageShortTitle || project.title}
                    onChange={(e) => handleChange('homepageShortTitle', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Homepage Badge</label>
                  <input
                    type="text"
                    value={project.homepageBadge || project.status}
                    onChange={(e) => handleChange('homepageBadge', e.target.value)}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Homepage Description</label>
                <textarea
                  rows={3}
                  value={project.homepageDescription || project.shortDescription}
                  onChange={(e) => handleChange('homepageDescription', e.target.value)}
                  className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                />
              </div>
            </div>
          )}

          {/* PUBLISHING TAB */}
          {activeTab === 'publishing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-3">Publishing Status &amp; Visibility</h2>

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
                    <span className="text-xs font-mono text-neutral-500">Make accessible publicly on portfolio and search engines</span>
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
                    <span className="text-xs font-mono text-neutral-500">Highlight in featured listings</span>
                  </div>
                </label>
              </div>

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
