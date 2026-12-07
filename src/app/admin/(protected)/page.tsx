'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FolderGit2,
  Award,
  User,
  Clock,
  LogOut,
  Plus,
  Edit,
  Trash2,
  Eye,
  Database,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { Profile, Project, Achievement, ExperienceItem } from '@/types';
import { ProjectImageUploader } from '@/components/admin/ProjectImageUploader';
import { DeleteConfirmationModal } from '@/components/admin/DeleteConfirmationModal';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'projects' | 'achievements' | 'journey' | 'profile'
  >('overview');

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    college: '',
    degree: '',
    cgpa: 8.7,
    email: '',
    phoneDisplay: '',
    whatsapp: '',
    linkedin: '',
    github: '',
    instagram: '',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveMsg, setProfileSaveMsg] = useState('');

  const [projects, setProjects] = useState<Project[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Deletion Modal State
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    entityType: 'PROJECT' | 'ACHIEVEMENT';
    entityId: string;
    entityTitle: string;
  }>({
    isOpen: false,
    entityType: 'PROJECT',
    entityId: '',
    entityTitle: '',
  });
  const [isDeletingEntity, setIsDeletingEntity] = useState(false);
  const [actionToastMessage, setActionToastMessage] = useState('');

  const [isSeeding, setIsSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const router = useRouter();

  const handleInitiateDeleteProject = (p: Project) => {
    setDeleteModalState({
      isOpen: true,
      entityType: 'PROJECT',
      entityId: p.id,
      entityTitle: p.title,
    });
  };

  const handleInitiateDeleteAchievement = (a: Achievement) => {
    setDeleteModalState({
      isOpen: true,
      entityType: 'ACHIEVEMENT',
      entityId: a.id,
      entityTitle: a.title,
    });
  };

  const handleConfirmDelete = async () => {
    const { entityType, entityId } = deleteModalState;
    if (!entityId) return;

    setIsDeletingEntity(true);
    setActionToastMessage('');
    try {
      const endpoint = entityType === 'PROJECT' ? `/api/admin/projects/${entityId}` : `/api/admin/achievements/${entityId}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Failed to delete ${entityType.toLowerCase()}`);
      }

      if (entityType === 'PROJECT') {
        setProjects((prev) => prev.filter((p) => p.id !== entityId));
        setActionToastMessage('PROJECT DELETED SUCCESSFULLY');
      } else {
        setAchievements((prev) => prev.filter((a) => a.id !== entityId));
        setActionToastMessage('ACHIEVEMENT DELETED SUCCESSFULLY');
      }

      setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
    } catch (err: any) {
      throw err;
    } finally {
      setIsDeletingEntity(false);
    }
  };

  useEffect(() => {
    async function loadAdminData() {
      const [profRes, projRes, achRes, journeyRes] = await Promise.all([
        fetch('/api/admin/profile'),
        fetch('/api/admin/projects'),
        fetch('/api/admin/achievements'),
        fetch('/api/admin/journey'),
      ]);

      if (profRes.status === 401 || projRes.status === 401) {
        router.replace('/admin/login');
        return;
      }

      const profData = profRes.ok ? await profRes.json() : null;
      const projData = projRes.ok ? await projRes.json() : null;
      const achData = achRes.ok ? await achRes.json() : null;
      const journeyData = journeyRes.ok ? await journeyRes.json() : null;

      const p: Profile | null = profData?.profile || null;
      const proj: Project[] = projData?.projects || [];
      const ach: Achievement[] = achData?.achievements || [];
      const exp: ExperienceItem[] = journeyData?.experience || [];

      setProfile(p);
      if (p) {
        setProfileForm({
          name: p.name || '',
          college: p.college || '',
          degree: p.degree || '',
          cgpa: p.cgpa || 8.7,
          email: p.contact?.email || p.email || '',
          phoneDisplay: p.contact?.phoneDisplay || '+91 63824 45409',
          whatsapp: p.contact?.whatsapp || '916382445409',
          linkedin: p.contact?.socials?.linkedin || '',
          github: p.contact?.socials?.github || '',
          instagram: p.contact?.socials?.instagram || '',
        });
      }
      setProjects(proj);
      setAchievements(ach);
      setExperiences(exp);
    }
    loadAdminData();
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingProfile(true);
    setProfileSaveMsg('');
    try {
      const phoneDigits = profileForm.phoneDisplay.replace(/[^\d+]/g, '');
      const rawWhatsapp = profileForm.whatsapp.replace(/[^\d]/g, '');

      const updatedContact = {
        email: profileForm.email.trim(),
        phone: phoneDigits,
        phoneDisplay: profileForm.phoneDisplay.trim(),
        whatsapp: rawWhatsapp,
        socials: {
          linkedin: profileForm.linkedin.trim(),
          github: profileForm.github.trim(),
          instagram: profileForm.instagram.trim(),
        },
      };

      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileForm.name,
          college: profileForm.college,
          degree: profileForm.degree,
          cgpa: Number(profileForm.cgpa),
          email: profileForm.email.trim(),
          contact: updatedContact,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save profile');
      }

      setProfile(data.profile);
      setProfileSaveMsg('Contact & Profile Information Saved to Firebase RTDB!');
    } catch (err: any) {
      setProfileSaveMsg(`Failed to save profile: ${err.message || err}`);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    setSeedMessage('');
    try {
      const res = await fetch('/api/admin/database/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: false }),
      });
      const data = await res.json();
      setIsSeeding(false);
      setSeedMessage(data.message || 'Realtime Database Seeding Completed!');
    } catch (err: any) {
      setIsSeeding(false);
      setSeedMessage(`Failed to seed Realtime Database: ${err.message || err}`);
    }
  };

  const isErrorMessage = seedMessage.includes('Failed') || seedMessage.includes('Error') || seedMessage.includes('error');
  const isWarningMessage = seedMessage.includes('Skipped') || seedMessage.includes('Warning') || seedMessage.includes('already populated');

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects CMS', icon: FolderGit2 },
    { id: 'achievements', label: 'Achievements CMS', icon: Award },
    { id: 'journey', label: 'Journey Timeline', icon: Clock },
    { id: 'profile', label: 'Profile CMS', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex select-none">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#090909] text-white flex flex-col justify-between p-6 shrink-0 hidden md:flex">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-white/10">
            <div className="w-9 h-9 rounded-full bg-white text-black font-mono font-bold flex items-center justify-center text-sm shadow-sm">
              MB
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">PORTFOLIO CMS</h2>
              <span className="text-[10px] font-mono text-neutral-400 uppercase">Realtime Database</span>
            </div>
          </div>

          <nav className="space-y-1">
            <Link
              href="/admin/homepage"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors mb-1 border border-white/10"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Homepage Manager</span>
            </Link>

            <Link
              href="/admin/system"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold text-neutral-400 hover:text-white hover:bg-white/5 transition-colors mb-2 border border-white/10"
            >
              <Database className="w-4 h-4 text-blue-400" />
              <span>System Status</span>
            </Link>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                    isActive ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between">
          <Link href="/" target="_blank" className="text-xs font-mono text-neutral-400 hover:text-white flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Site ↗</span>
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs font-mono text-neutral-400 hover:text-red-400 flex items-center gap-1 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-black/10 gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-950 uppercase tracking-tight">
              ADMIN DASHBOARD
            </h1>
            <p className="text-xs font-mono text-neutral-500 mt-1">
              Mohanasundaram B • Portfolio Content &amp; Media Management System
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/system"
              className="px-4 py-2 border border-black/20 text-neutral-900 bg-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-50 flex items-center gap-1.5 shadow-2xs"
            >
              <Database className="w-3.5 h-3.5 text-blue-600" />
              <span>SYSTEM STATUS</span>
            </Link>

            <Link
              href="/"
              target="_blank"
              className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-800 flex items-center gap-1.5 shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Site</span>
            </Link>
          </div>
        </div>

        {actionToastMessage && (
          <div className="p-3.5 border border-emerald-300 bg-emerald-100 text-emerald-950 text-xs font-mono rounded-lg mb-6 flex items-center justify-between">
            <span>{actionToastMessage}</span>
            <button onClick={() => setActionToastMessage('')} className="text-emerald-800 hover:text-black font-bold">×</button>
          </div>
        )}

        {seedMessage && (
          <div
            className={`p-3.5 border text-xs font-mono rounded-lg mb-6 ${
              isErrorMessage
                ? 'bg-red-100 border-red-300 text-red-950'
                : isWarningMessage
                ? 'bg-amber-100 border-amber-300 text-amber-950'
                : 'bg-emerald-100 border-emerald-300 text-emerald-950'
            }`}
          >
            {seedMessage}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs">
                <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                  Published Projects
                </span>
                <span className="text-4xl font-extrabold font-mono text-neutral-950">
                  {projects.filter((p) => p.published).length}
                </span>
              </div>

              <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs">
                <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                  Total Projects
                </span>
                <span className="text-4xl font-extrabold font-mono text-neutral-950">
                  {projects.length}
                </span>
              </div>

              <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs">
                <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                  Achievements / Patent
                </span>
                <span className="text-4xl font-extrabold font-mono text-neutral-950">
                  {achievements.length}
                </span>
              </div>

              <div className="bg-white p-6 rounded-xl border border-black/10 shadow-2xs">
                <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                  Academic CGPA
                </span>
                <span className="text-4xl font-extrabold font-mono text-neutral-950">
                  {profile?.cgpa || 8.7}
                </span>
              </div>
            </div>

            {/* Projects Summary */}
            <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs">
              <h3 className="text-base font-bold text-neutral-950 mb-4">Active Projects Summary</h3>
              <div className="divide-y divide-black/5">
                {projects.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between text-xs font-mono">
                    <div>
                      <span className="font-bold text-neutral-900">{p.title}</span>
                      <span className="text-neutral-400 ml-3">({p.category})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 bg-neutral-100 border border-black/10 rounded text-[10px]">
                        {p.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] ${p.published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {p.published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PROJECTS TAB */}
        {activeTab === 'projects' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <h3 className="text-lg font-bold text-neutral-950">Projects Collection ({projects.length})</h3>
              <button className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add New Project</span>
              </button>
            </div>

            <div className="divide-y divide-black/10 space-y-4">
              {projects.map((p) => {
                const isEditing = editingProjectId === p.id;
                return (
                  <div key={p.id} className="pt-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                          <span>{p.title}</span>
                          {p.coverImageUrl && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono rounded font-normal">
                              Has Cover Image
                            </span>
                          )}
                        </h4>
                        <span className="text-xs font-mono text-neutral-500">{p.category} • {p.status}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                        <Link
                          href={`/admin/projects/${p.id}/edit`}
                          className="px-3 py-1.5 bg-black text-white rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 hover:bg-neutral-800 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>EDIT FULL PROJECT</span>
                        </Link>
                        <button
                          onClick={() => setEditingProjectId(isEditing ? null : p.id)}
                          className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 ${
                            isEditing ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:text-black'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{isEditing ? 'Close Cover' : 'Quick Cover'}</span>
                        </button>
                        <button
                          onClick={() => handleInitiateDeleteProject(p)}
                          className="px-3 py-1.5 bg-white border border-red-200 text-red-700 hover:border-red-400 hover:bg-red-50 rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>DELETE</span>
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-2">
                        <ProjectImageUploader
                          project={p}
                          onUpdateSuccess={(updatedP) => {
                            setProjects((prev) => prev.map((item) => (item.id === updatedP.id ? updatedP : item)));
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS TAB */}
        {activeTab === 'achievements' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-neutral-950">Achievements &amp; Patent Entries ({achievements.length})</h3>
              <button className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add Achievement</span>
              </button>
            </div>
            <div className="divide-y divide-black/10">
              {achievements.map((a) => (
                <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900">{a.title}</h4>
                    <span className="text-xs font-mono text-neutral-500">{a.organizer} • {a.result} ({a.date})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/achievements/${a.id}/edit`}
                      className="px-3 py-1.5 bg-black text-white rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 hover:bg-neutral-800 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>EDIT FULL ACHIEVEMENT</span>
                    </Link>
                    <button
                      onClick={() => handleInitiateDeleteAchievement(a)}
                      className="px-3 py-1.5 bg-white border border-red-200 text-red-700 hover:border-red-400 hover:bg-red-50 rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>DELETE</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* JOURNEY TIMELINE TAB */}
        {activeTab === 'journey' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-neutral-950">Journey Timeline Nodes ({experiences.length})</h3>
              <button className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add Milestone</span>
              </button>
            </div>
            <div className="divide-y divide-black/10">
              {experiences.map((e) => (
                <div key={e.id} className="py-4 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900">{e.role}</h4>
                    <span className="text-xs font-mono text-neutral-500">{e.year} • {e.organization}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && profile && (
          <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-black/10 p-8 shadow-2xs space-y-8">
            <div>
              <h3 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-4 uppercase tracking-tight">
                Edit Profile CMS Document
              </h3>
              <p className="text-xs font-mono text-neutral-500 mt-2">
                Centralized Profile &amp; Contact Data Source — Synced with Firebase Realtime Database
              </p>
            </div>

            {profileSaveMsg && (
              <div
                className={`p-3.5 border text-xs font-mono rounded-lg ${
                  profileSaveMsg.includes('Failed')
                    ? 'bg-red-100 border-red-300 text-red-950'
                    : 'bg-emerald-100 border-emerald-300 text-emerald-950'
                }`}
              >
                {profileSaveMsg}
              </div>
            )}

            {/* GENERAL DETAILS */}
            <div>
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-4">
                General Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-semibold focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    College Institution
                  </label>
                  <input
                    type="text"
                    value={profileForm.college}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, college: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    Degree &amp; Major
                  </label>
                  <input
                    type="text"
                    value={profileForm.degree}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, degree: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    Academic CGPA
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={profileForm.cgpa}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, cgpa: parseFloat(e.target.value) || 0 }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            </div>

            {/* CONTACT & SOCIAL LINKS SECTION */}
            <div className="pt-6 border-t border-black/10">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-4">
                CONTACT &amp; SOCIAL LINKS
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    PHONE NUMBER
                  </label>
                  <input
                    type="text"
                    value={profileForm.phoneDisplay}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, phoneDisplay: e.target.value }))}
                    placeholder="+91 63824 45409"
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    WHATSAPP NUMBER
                  </label>
                  <input
                    type="text"
                    value={profileForm.whatsapp}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
                    placeholder="916382445409"
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    LINKEDIN URL
                  </label>
                  <input
                    type="url"
                    value={profileForm.linkedin}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, linkedin: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    GITHUB URL
                  </label>
                  <input
                    type="url"
                    value={profileForm.github}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, github: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    INSTAGRAM URL
                  </label>
                  <input
                    type="url"
                    value={profileForm.instagram}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, instagram: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-black/10 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-6 py-3 bg-black text-white text-xs font-mono uppercase font-bold rounded hover:bg-neutral-800 transition-colors disabled:opacity-50"
              >
                {isSavingProfile ? 'SAVING...' : 'SAVE CONTACT INFORMATION'}
              </button>
            </div>
          </form>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        <DeleteConfirmationModal
          isOpen={deleteModalState.isOpen}
          entityType={deleteModalState.entityType}
          entityTitle={deleteModalState.entityTitle}
          isDeleting={isDeletingEntity}
          onClose={() => setDeleteModalState((prev) => ({ ...prev, isOpen: false }))}
          onConfirm={handleConfirmDelete}
        />
      </main>
    </div>
  );
}
