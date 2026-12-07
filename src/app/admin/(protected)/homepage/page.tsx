'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FolderGit2,
  Award,
  Eye,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { Project, Achievement, HomepageSectionConfig } from '@/types';

const DEFAULT_PROJECTS_CONFIG: HomepageSectionConfig = {
  id: 'projects',
  enabled: true,
  eyebrow: '04 / BUILDING REAL THINGS',
  heading: 'Then ideas became products.',
  description:
    'From deep learning agricultural diagnostic platforms to smart load forecasting models and hardware IoT micro-controllers, here is the proof of engineering execution.',
  featuredLabel: 'FEATURED PRODUCT CASE STUDIES',
};

const DEFAULT_COMPETITIONS_CONFIG: HomepageSectionConfig = {
  id: 'competitions',
  enabled: true,
  eyebrow: '05 / TESTING MYSELF UNDER PRESSURE',
  heading: 'Building taught me skills.\nCompetition taught me pressure.',
  description:
    'Hackathons forced me to convert software concepts into working code against strict countdown clocks. Here are key competition recognitions earned through high-intensity problem solving.',
  maxItems: 6,
};

export default function AdminHomepageManagerPage() {
  const router = useRouter();
  const [sections, setSections] = useState<Record<string, HomepageSectionConfig>>({});
  const [projects, setProjects] = useState<Project[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [activeTab, setActiveTab] = useState<'projects' | 'competitions'>('projects');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [secRes, projRes, achRes] = await Promise.all([
        fetch('/api/admin/homepage', { cache: 'no-store' }),
        fetch('/api/admin/projects', { cache: 'no-store' }),
        fetch('/api/admin/achievements', { cache: 'no-store' }),
      ]);
      if (secRes.status === 401 || projRes.status === 401 || achRes.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (!secRes.ok || !projRes.ok || !achRes.ok) {
        throw new Error('Failed to load homepage CMS configuration.');
      }
      const [secData, projData, achData] = await Promise.all([
        secRes.json(),
        projRes.json(),
        achRes.json(),
      ]);
      setSections(secData.sections || {});
      setProjects(projData.projects || []);
      setAchievements(achData.achievements || []);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load homepage data.');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const projectsConfig: HomepageSectionConfig = {
    ...DEFAULT_PROJECTS_CONFIG,
    ...(sections['projects'] || {}),
    id: 'projects',
  };

  const competitionsConfig: HomepageSectionConfig = {
    ...DEFAULT_COMPETITIONS_CONFIG,
    ...(sections['competitions'] || {}),
    id: 'competitions',
  };

  const handleSectionTextSave = async (sectionKey: 'projects' | 'competitions') => {
    const config = sectionKey === 'projects' ? projectsConfig : competitionsConfig;
    if (!config.heading?.trim() || !config.description?.trim()) {
      setStatusError(true);
      setStatusMsg('Section heading and description cannot be empty.');
      return;
    }

    setIsSaving(true);
    setStatusMsg('');
    setStatusError(false);
    try {
      const res = await fetch('/api/admin/homepage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionKey, config }),
      });
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.section) {
        throw new Error(data.error || 'Failed to save section settings');
      }

      setSections((prev) => ({
        ...prev,
        [sectionKey]: data.section,
      }));
      setStatusMsg(`✓ Saved ${sectionKey} section settings to MongoDB Atlas!`);
      router.refresh();
    } catch (err: any) {
      setStatusError(true);
      setStatusMsg(`Failed to save: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  const persistProjectUpdate = async (updated: Project) => {
    setStatusError(false);
    const res = await fetch('/api/admin/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: updated }),
    });
    if (res.status === 401) {
      router.replace('/admin/login');
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      setStatusError(true);
      setStatusMsg(`Failed to update project: ${data.error || res.statusText}`);
      return;
    }
    if (data.project) {
      setProjects((prev) => prev.map((item) => (item.id === data.project.id ? data.project : item)));
    }
    setStatusMsg(`✓ Updated homepage display for ${updated.title}`);
    router.refresh();
  };

  const persistAchievementUpdate = async (updated: Achievement) => {
    setStatusError(false);
    const res = await fetch('/api/admin/achievements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ achievement: updated }),
    });
    if (res.status === 401) {
      router.replace('/admin/login');
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      setStatusError(true);
      setStatusMsg(`Failed to update achievement: ${data.error || res.statusText}`);
      return;
    }
    if (data.achievement) {
      setAchievements((prev) =>
        prev.map((item) => (item.id === data.achievement.id ? data.achievement : item))
      );
    }
    setStatusMsg(`✓ Updated homepage display for ${updated.title}`);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex flex-col md:flex-row select-none">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#090909] text-white flex-col justify-between p-6 shrink-0 hidden md:flex">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/10">
            <div className="w-9 h-9 rounded-full bg-white text-black font-mono font-bold flex items-center justify-center text-sm shadow-sm">
              MB
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">HOMEPAGE CMS</h2>
              <span className="text-[10px] font-mono text-neutral-400 uppercase">Control Center</span>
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
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-white text-black transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Homepage Manager</span>
            </Link>
            <Link
              href="/admin?tab=projects"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <FolderGit2 className="w-4 h-4" />
              <span>Projects CMS</span>
            </Link>
            <Link
              href="/admin?tab=achievements"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Award className="w-4 h-4" />
              <span>Achievements CMS</span>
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

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 md:p-10 overflow-y-auto">
        <div className="flex md:hidden items-center justify-between gap-2 pb-4 mb-4 border-b border-black/10">
          <Link href="/admin" className="px-3 py-1.5 bg-black text-white rounded text-xs font-mono font-bold">
            ← Dashboard
          </Link>
          <Link href="/admin?tab=projects" className="px-3 py-1.5 bg-white border border-black/15 rounded text-xs font-mono">
            Projects
          </Link>
          <Link href="/admin?tab=achievements" className="px-3 py-1.5 bg-white border border-black/15 rounded text-xs font-mono">
            Achievements
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-black/10 gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-950 uppercase tracking-tight">
              HOMEPAGE CONTENT MANAGER
            </h1>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Configure Homepage Section Texts, Featured Items &amp; Ordering
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-800 flex items-center gap-1.5 shadow-2xs"
            >
              <span>PREVIEW HOMEPAGE ↗</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {loadError && (
          <div className="p-4 bg-red-100 border border-red-300 text-red-950 text-xs font-mono rounded-lg mb-6 flex items-center justify-between gap-3">
            <span>{loadError}</span>
            <button onClick={loadData} className="px-3 py-1 bg-red-900 text-white rounded flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {statusMsg && (
          <div
            className={`p-3.5 border text-xs font-mono rounded-lg mb-6 flex items-center gap-2 ${
              statusError ? 'bg-red-100 border-red-300 text-red-950' : 'bg-emerald-100 border-emerald-300 text-emerald-950'
            }`}
          >
            {statusError ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{statusMsg}</span>
          </div>
        )}

        {isLoading ? (
          <div className="p-12 bg-white rounded-xl border border-black/10 text-center font-mono text-xs text-neutral-500">
            Loading homepage section settings from MongoDB Atlas...
          </div>
        ) : (
          <>
            {/* Tab Selector */}
            <div className="flex items-center gap-2 mb-8 border-b border-black/10 pb-4">
              <button
                onClick={() => setActiveTab('projects')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase transition-colors ${
                  activeTab === 'projects' ? 'bg-black text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                04 / Projects Section
              </button>
              <button
                onClick={() => setActiveTab('competitions')}
                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase transition-colors ${
                  activeTab === 'competitions' ? 'bg-black text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                05 / Competitions Section
              </button>
            </div>

            {activeTab === 'projects' && (
              <div className="space-y-8">
                <div className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
                  <div className="flex items-center justify-between border-b border-black/10 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-neutral-950">Projects Section Text Settings</h3>
                      <p className="text-xs font-mono text-neutral-500">Edit eyebrow, heading, and description text</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <span className="text-xs font-mono font-bold uppercase">Section Enabled</span>
                      <input
                        type="checkbox"
                        checked={projectsConfig.enabled}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            projects: { ...projectsConfig, enabled: e.target.checked },
                          })
                        }
                        className="w-4 h-4 rounded text-black focus:ring-black"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Eyebrow</label>
                      <input
                        type="text"
                        value={projectsConfig.eyebrow || ''}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            projects: { ...projectsConfig, eyebrow: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Heading</label>
                      <textarea
                        rows={2}
                        value={projectsConfig.heading || ''}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            projects: { ...projectsConfig, heading: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Description</label>
                      <textarea
                        rows={3}
                        value={projectsConfig.description || ''}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            projects: { ...projectsConfig, description: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-black/10 flex justify-end">
                    <button
                      onClick={() => handleSectionTextSave('projects')}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-black text-white text-xs font-mono uppercase font-bold rounded flex items-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? 'Saving...' : 'Save Section Text'}</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
                  <h3 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-4">
                    Featured Projects List ({projects.filter((p) => p.showOnHomepage !== false).length} Active)
                  </h3>

                  {projects.length === 0 ? (
                    <p className="text-xs font-mono text-neutral-500">No projects found in database.</p>
                  ) : (
                    <div className="divide-y divide-black/10">
                      {projects.map((p, idx) => (
                        <div key={p.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                              <span>{p.title}</span>
                              {p.showOnHomepage !== false ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono rounded">
                                  On Homepage
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-neutral-100 text-neutral-500 text-[10px] font-mono rounded">
                                  Hidden
                                </span>
                              )}
                            </h4>
                            <span className="text-xs font-mono text-neutral-500">
                              {p.category} • {p.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1 font-mono text-xs">
                              <span className="text-neutral-400">Order:</span>
                              <input
                                type="number"
                                value={p.homepageOrder ?? idx + 1}
                                onChange={(e) => {
                                  const nextOrder = parseInt(e.target.value, 10) || 1;
                                  setProjects((prev) =>
                                    prev.map((item) => (item.id === p.id ? { ...item, homepageOrder: nextOrder } : item))
                                  );
                                }}
                                onBlur={(e) => {
                                  const nextOrder = parseInt(e.currentTarget.value, 10) || 1;
                                  persistProjectUpdate({ ...p, homepageOrder: nextOrder });
                                }}
                                className="w-14 px-2 py-1 border border-black/15 rounded text-center"
                              />
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer text-xs font-mono">
                              <span>Show</span>
                              <input
                                type="checkbox"
                                checked={p.showOnHomepage !== false}
                                onChange={(e) => {
                                  const updated = { ...p, showOnHomepage: e.target.checked };
                                  setProjects((prev) => prev.map((item) => (item.id === p.id ? updated : item)));
                                  persistProjectUpdate(updated);
                                }}
                                className="w-4 h-4 text-black rounded"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'competitions' && (
              <div className="space-y-8">
                <div className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
                  <div className="flex items-center justify-between border-b border-black/10 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-neutral-950">Competitions Section Text Settings</h3>
                      <p className="text-xs font-mono text-neutral-500">
                        Edit eyebrow, heading, description, and max items
                      </p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <span className="text-xs font-mono font-bold uppercase">Section Enabled</span>
                      <input
                        type="checkbox"
                        checked={competitionsConfig.enabled}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            competitions: { ...competitionsConfig, enabled: e.target.checked },
                          })
                        }
                        className="w-4 h-4 rounded text-black focus:ring-black"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Eyebrow</label>
                        <input
                          type="text"
                          value={competitionsConfig.eyebrow || ''}
                          onChange={(e) =>
                            setSections({
                              ...sections,
                              competitions: { ...competitionsConfig, eyebrow: e.target.value },
                            })
                          }
                          className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">
                          Max Cards Displayed
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={competitionsConfig.maxItems || 6}
                          onChange={(e) =>
                            setSections({
                              ...sections,
                              competitions: {
                                ...competitionsConfig,
                                maxItems: Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 6)),
                              },
                            })
                          }
                          className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Heading</label>
                      <textarea
                        rows={2}
                        value={competitionsConfig.heading || ''}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            competitions: { ...competitionsConfig, heading: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-bold uppercase text-neutral-700 mb-2">Description</label>
                      <textarea
                        rows={3}
                        value={competitionsConfig.description || ''}
                        onChange={(e) =>
                          setSections({
                            ...sections,
                            competitions: { ...competitionsConfig, description: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-black/10 flex justify-end">
                    <button
                      onClick={() => handleSectionTextSave('competitions')}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-black text-white text-xs font-mono uppercase font-bold rounded flex items-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? 'Saving...' : 'Save Section Text'}</span>
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xs space-y-6">
                  <h3 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-4">
                    Featured Competitions &amp; Recognitions ({achievements.filter((a) => a.showOnHomepage !== false).length} Active)
                  </h3>

                  {achievements.length === 0 ? (
                    <p className="text-xs font-mono text-neutral-500">No achievements found in database.</p>
                  ) : (
                    <div className="divide-y divide-black/10">
                      {achievements.map((a, idx) => (
                        <div key={a.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                              <span>{a.title}</span>
                              {a.showOnHomepage !== false ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono rounded">
                                  On Homepage
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 bg-neutral-100 text-neutral-500 text-[10px] font-mono rounded">
                                  Hidden
                                </span>
                              )}
                            </h4>
                            <span className="text-xs font-mono text-neutral-500">
                              {a.organizer} • {a.result}
                            </span>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1 font-mono text-xs">
                              <span className="text-neutral-400">Order:</span>
                              <input
                                type="number"
                                value={a.homepageOrder ?? idx + 1}
                                onChange={(e) => {
                                  const nextOrder = parseInt(e.target.value, 10) || 1;
                                  setAchievements((prev) =>
                                    prev.map((item) => (item.id === a.id ? { ...item, homepageOrder: nextOrder } : item))
                                  );
                                }}
                                onBlur={(e) => {
                                  const nextOrder = parseInt(e.currentTarget.value, 10) || 1;
                                  persistAchievementUpdate({ ...a, homepageOrder: nextOrder });
                                }}
                                className="w-14 px-2 py-1 border border-black/15 rounded text-center"
                              />
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer text-xs font-mono">
                              <span>Show</span>
                              <input
                                type="checkbox"
                                checked={a.showOnHomepage !== false}
                                onChange={(e) => {
                                  const updated = { ...a, showOnHomepage: e.target.checked };
                                  setAchievements((prev) => prev.map((item) => (item.id === a.id ? updated : item)));
                                  persistAchievementUpdate(updated);
                                }}
                                className="w-4 h-4 text-black rounded"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
