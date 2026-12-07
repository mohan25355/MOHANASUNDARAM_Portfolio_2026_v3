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
  Wrench,
  MessageSquare,
  Mail,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  Profile,
  Project,
  Achievement,
  ExperienceItem,
  SkillCategory,
  Testimonial,
  ContactMessage,
} from '@/types';
import { ProjectImageUploader } from '@/components/admin/ProjectImageUploader';
import { DeleteConfirmationModal } from '@/components/admin/DeleteConfirmationModal';
import { logoutFirebaseClient } from '@/lib/firebase/auth';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'projects' | 'achievements' | 'journey' | 'skills' | 'testimonials' | 'messages' | 'profile'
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
  const [skills, setSkills] = useState<SkillCategory[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [isCreatingEntity, setIsCreatingEntity] = useState(false);

  const [editingMilestone, setEditingMilestone] = useState<{
    id: string;
    year: string;
    role: string;
    organization: string;
    location: string;
    description: string;
    technologiesText: string;
    achievementsText: string;
    type: ExperienceItem['type'];
    sortOrder: number;
  } | null>(null);

  const [editingSkill, setEditingSkill] = useState<{
    id: string;
    number: string;
    categoryName: string;
    skillsText: string;
  } | null>(null);

  const [editingTestimonial, setEditingTestimonial] = useState<{
    id: string;
    quote: string;
    authorName: string;
    authorRole: string;
    published: boolean;
    isPlaceholder: boolean;
  } | null>(null);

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
      const [profRes, projRes, achRes, journeyRes, skillsRes, testRes, msgRes] = await Promise.all([
        fetch('/api/admin/profile'),
        fetch('/api/admin/projects'),
        fetch('/api/admin/achievements'),
        fetch('/api/admin/journey'),
        fetch('/api/admin/skills'),
        fetch('/api/admin/testimonials'),
        fetch('/api/admin/messages'),
      ]);

      if (profRes.status === 401 || projRes.status === 401) {
        router.replace('/admin/login');
        return;
      }

      const profData = profRes.ok ? await profRes.json() : null;
      const projData = projRes.ok ? await projRes.json() : null;
      const achData = achRes.ok ? await achRes.json() : null;
      const journeyData = journeyRes.ok ? await journeyRes.json() : null;
      const skillsData = skillsRes.ok ? await skillsRes.json() : null;
      const testData = testRes.ok ? await testRes.json() : null;
      const msgData = msgRes.ok ? await msgRes.json() : null;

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
      setSkills(skillsData?.skills || []);
      setTestimonials(testData?.testimonials || []);
      setMessages(msgData?.messages || []);
    }
    loadAdminData();
  }, [router]);

  const handleCreateProject = async () => {
    setIsCreatingEntity(true);
    setActionToastMessage('');
    try {
      const suffix = Date.now().toString(36);
      const id = `project-${suffix}`;
      const newProject: Project = {
        id,
        slug: `new-project-${suffix}`,
        title: 'Untitled Project',
        category: 'Web Development',
        shortDescription: 'Draft project description.',
        featured: false,
        coverImage: '',
        gallery: [],
        year: String(new Date().getFullYear()),
        role: 'Lead Developer',
        status: 'In Development',
        technologies: ['Next.js', 'TypeScript'],
        problem: '',
        idea: '',
        solution: '',
        myContribution: '',
        architectureWorkflow: '',
        challenges: '',
        solutionProcess: '',
        outcome: '',
        learnings: '',
        published: false,
        sortOrder: projects.length + 1,
      };
      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: newProject }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create project');
      router.push(`/admin/projects/${id}/edit`);
    } catch (err: any) {
      setActionToastMessage(`ERROR: ${err.message || 'Could not create project'}`);
    } finally {
      setIsCreatingEntity(false);
    }
  };

  const handleCreateAchievement = async () => {
    setIsCreatingEntity(true);
    setActionToastMessage('');
    try {
      const suffix = Date.now().toString(36);
      const id = `achievement-${suffix}`;
      const newAchievement: Achievement = {
        id,
        slug: `new-achievement-${suffix}`,
        title: 'Untitled Achievement',
        category: 'Hackathons',
        eventName: 'Event Name',
        organizer: 'Organizer',
        date: String(new Date().getFullYear()),
        result: 'Winner',
        coverImage: '',
        eventMemory: 'Draft achievement entry.',
        published: false,
        sortOrder: achievements.length + 1,
      };
      const res = await fetch('/api/admin/achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievement: newAchievement }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create achievement');
      router.push(`/admin/achievements/${id}/edit`);
    } catch (err: any) {
      setActionToastMessage(`ERROR: ${err.message || 'Could not create achievement'}`);
    } finally {
      setIsCreatingEntity(false);
    }
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone) return;
    setActionToastMessage('');
    const payload: ExperienceItem = {
      id: editingMilestone.id,
      year: editingMilestone.year,
      role: editingMilestone.role,
      organization: editingMilestone.organization,
      location: editingMilestone.location,
      description: editingMilestone.description,
      technologies: editingMilestone.technologiesText.split(',').map((s) => s.trim()).filter(Boolean),
      achievements: editingMilestone.achievementsText.split('\n').map((s) => s.trim()).filter(Boolean),
      type: editingMilestone.type,
      sortOrder: Number(editingMilestone.sortOrder) || 1,
    };
    const res = await fetch('/api/admin/journey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionToastMessage(`ERROR: ${data.error || 'Failed to save milestone'}`);
      return;
    }
    setExperiences((prev) => {
      const exists = prev.some((x) => x.id === data.experience.id);
      const next = exists
        ? prev.map((x) => (x.id === data.experience.id ? data.experience : x))
        : [...prev, data.experience];
      return next.sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setEditingMilestone(null);
    setActionToastMessage('JOURNEY MILESTONE SAVED');
  };

  const handleDeleteMilestone = async (id: string) => {
    const res = await fetch(`/api/admin/journey?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setExperiences((prev) => prev.filter((x) => x.id !== id));
      setActionToastMessage('JOURNEY MILESTONE DELETED');
    }
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkill) return;
    const payload: SkillCategory = {
      id: editingSkill.id,
      number: editingSkill.number,
      categoryName: editingSkill.categoryName,
      skills: editingSkill.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    const res = await fetch('/api/admin/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionToastMessage(`ERROR: ${data.error || 'Failed to save skill category'}`);
      return;
    }
    setSkills((prev) => {
      const exists = prev.some((x) => x.id === data.skillCategory.id);
      const next = exists
        ? prev.map((x) => (x.id === data.skillCategory.id ? data.skillCategory : x))
        : [...prev, data.skillCategory];
      return next.sort((a, b) => Number(a.number) - Number(b.number));
    });
    setEditingSkill(null);
    setActionToastMessage('SKILL CATEGORY SAVED');
  };

  const handleDeleteSkill = async (id: string) => {
    const res = await fetch(`/api/admin/skills?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setSkills((prev) => prev.filter((x) => x.id !== id));
      setActionToastMessage('SKILL CATEGORY DELETED');
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    const res = await fetch('/api/admin/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingTestimonial),
    });
    const data = await res.json();
    if (!res.ok) {
      setActionToastMessage(`ERROR: ${data.error || 'Failed to save testimonial'}`);
      return;
    }
    setTestimonials((prev) => {
      const exists = prev.some((x) => x.id === data.testimonial.id);
      return exists
        ? prev.map((x) => (x.id === data.testimonial.id ? data.testimonial : x))
        : [...prev, data.testimonial];
    });
    setEditingTestimonial(null);
    setActionToastMessage('TESTIMONIAL SAVED');
  };

  const handleDeleteTestimonial = async (id: string) => {
    const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setTestimonials((prev) => prev.filter((x) => x.id !== id));
      setActionToastMessage('TESTIMONIAL DELETED');
    }
  };

  const handleToggleMessageRead = async (msg: ContactMessage) => {
    const res = await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msg.id, read: !msg.read }),
    });
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, read: !msg.read } : m)));
    }
  };

  const handleDeleteMessage = async (id: string) => {
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setActionToastMessage('MESSAGE DELETED');
    }
  };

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
      setProfileSaveMsg('Contact & Profile Information Saved to MongoDB Atlas!');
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
      setSeedMessage(data.message || 'MongoDB Database Seeding Completed!');
    } catch (err: any) {
      setIsSeeding(false);
      setSeedMessage(`Failed to seed MongoDB Database: ${err.message || err}`);
    }
  };

  const isErrorMessage = seedMessage.includes('Failed') || seedMessage.includes('Error') || seedMessage.includes('error');
  const isWarningMessage = seedMessage.includes('Skipped') || seedMessage.includes('Warning') || seedMessage.includes('already populated');

  const handleLogout = async () => {
    await logoutFirebaseClient();
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects CMS', icon: FolderGit2 },
    { id: 'achievements', label: 'Achievements CMS', icon: Award },
    { id: 'journey', label: 'Journey Timeline', icon: Clock },
    { id: 'skills', label: 'Skills Matrix', icon: Wrench },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquare },
    { id: 'messages', label: `Messages (${messages.filter((m) => !m.read).length})`, icon: Mail },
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
              <span className="text-[10px] font-mono text-neutral-400 uppercase">MongoDB Atlas</span>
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
              <button
                onClick={handleCreateProject}
                disabled={isCreatingEntity}
                className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingEntity ? 'Creating...' : 'Add New Project'}</span>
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
              <button
                onClick={handleCreateAchievement}
                disabled={isCreatingEntity}
                className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingEntity ? 'Creating...' : 'Add Achievement'}</span>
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
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-950">Journey Timeline Nodes ({experiences.length})</h3>
              <button
                onClick={() =>
                  setEditingMilestone({
                    id: `exp-${Date.now().toString(36)}`,
                    year: String(new Date().getFullYear()),
                    role: '',
                    organization: '',
                    location: '',
                    description: '',
                    technologiesText: '',
                    achievementsText: '',
                    type: 'Work',
                    sortOrder: experiences.length + 1,
                  })
                }
                className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Milestone</span>
              </button>
            </div>

            {editingMilestone && (
              <form onSubmit={handleSaveMilestone} className="p-5 bg-neutral-50 border border-black/15 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    required
                    placeholder="Year (e.g. 2026)"
                    value={editingMilestone.year}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, year: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                  />
                  <input
                    required
                    placeholder="Role / Milestone Title"
                    value={editingMilestone.role}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, role: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs"
                  />
                  <input
                    required
                    placeholder="Organization"
                    value={editingMilestone.organization}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, organization: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <select
                    value={editingMilestone.type}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, type: e.target.value as ExperienceItem['type'] })}
                    className="px-3 py-2 border border-black/15 rounded text-xs font-mono bg-white"
                  >
                    <option value="Work">Work</option>
                    <option value="Internship">Internship</option>
                    <option value="Education">Education</option>
                    <option value="Hackathon">Hackathon</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Sort Order"
                    value={editingMilestone.sortOrder}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, sortOrder: Number(e.target.value) || 1 })}
                    className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                  />
                  <input
                    placeholder="Technologies (comma-separated)"
                    value={editingMilestone.technologiesText}
                    onChange={(e) => setEditingMilestone({ ...editingMilestone, technologiesText: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Description / What I did"
                  value={editingMilestone.description}
                  onChange={(e) => setEditingMilestone({ ...editingMilestone, description: e.target.value })}
                  className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Outcomes / Achievements (one per line)"
                  value={editingMilestone.achievementsText}
                  onChange={(e) => setEditingMilestone({ ...editingMilestone, achievementsText: e.target.value })}
                  className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingMilestone(null)} className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                    Save Milestone
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-black/10">
              {experiences.map((e) => (
                <div key={e.id} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900">{e.role}</h4>
                    <span className="text-xs font-mono text-neutral-500">{e.year} • {e.organization} • #{e.sortOrder}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setEditingMilestone({
                          id: e.id,
                          year: e.year,
                          role: e.role,
                          organization: e.organization,
                          location: e.location || '',
                          description: e.description || '',
                          technologiesText: (e.technologies || []).join(', '),
                          achievementsText: (e.achievements || []).join('\n'),
                          type: e.type,
                          sortOrder: e.sortOrder,
                        })
                      }
                      className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteMilestone(e.id)}
                      className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SKILLS MATRIX TAB */}
        {activeTab === 'skills' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-950">Skills Matrix ({skills.length})</h3>
              <button
                onClick={() =>
                  setEditingSkill({
                    id: `skill-${Date.now().toString(36)}`,
                    number: String(skills.length + 1).padStart(2, '0'),
                    categoryName: '',
                    skillsText: '',
                  })
                }
                className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Skill Category</span>
              </button>
            </div>

            {editingSkill && (
              <form onSubmit={handleSaveSkill} className="p-5 bg-neutral-50 border border-black/15 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    required
                    placeholder="Order (e.g. 01)"
                    value={editingSkill.number}
                    onChange={(e) => setEditingSkill({ ...editingSkill, number: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                  />
                  <input
                    required
                    placeholder="Category Name (e.g. FRONTEND)"
                    value={editingSkill.categoryName}
                    onChange={(e) => setEditingSkill({ ...editingSkill, categoryName: e.target.value })}
                    className="sm:col-span-2 px-3 py-2 border border-black/15 rounded text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Skills (comma-separated, e.g. React, Next.js, TypeScript)"
                  value={editingSkill.skillsText}
                  onChange={(e) => setEditingSkill({ ...editingSkill, skillsText: e.target.value })}
                  className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingSkill(null)} className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                    Save Category
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-black/10">
              {skills.map((cat) => (
                <div key={cat.id} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-neutral-900">
                      <span className="font-mono text-neutral-400 mr-2">{cat.number}</span>
                      {cat.categoryName}
                    </h4>
                    <p className="text-xs font-mono text-neutral-500 mt-1">{(cat.skills || []).join(' • ')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setEditingSkill({
                          id: cat.id,
                          number: cat.number,
                          categoryName: cat.categoryName,
                          skillsText: (cat.skills || []).join(', '),
                        })
                      }
                      className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSkill(cat.id)}
                      className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TESTIMONIALS TAB */}
        {activeTab === 'testimonials' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-950">Testimonials ({testimonials.length})</h3>
              <button
                onClick={() =>
                  setEditingTestimonial({
                    id: `testimonial-${Date.now().toString(36)}`,
                    quote: '',
                    authorName: '',
                    authorRole: '',
                    published: true,
                    isPlaceholder: false,
                  })
                }
                className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800"
              >
                <Plus className="w-4 h-4" />
                <span>Add Testimonial</span>
              </button>
            </div>

            {editingTestimonial && (
              <form onSubmit={handleSaveTestimonial} className="p-5 bg-neutral-50 border border-black/15 rounded-lg space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    placeholder="Author Name"
                    value={editingTestimonial.authorName}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorName: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs"
                  />
                  <input
                    placeholder="Author Role / Organization"
                    value={editingTestimonial.authorRole}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorRole: e.target.value })}
                    className="px-3 py-2 border border-black/15 rounded text-xs"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Testimonial Quote"
                  value={editingTestimonial.quote}
                  onChange={(e) => setEditingTestimonial({ ...editingTestimonial, quote: e.target.value })}
                  className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <input
                      type="checkbox"
                      checked={editingTestimonial.published}
                      onChange={(e) => setEditingTestimonial({ ...editingTestimonial, published: e.target.checked })}
                    />
                    <span>Published</span>
                  </label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditingTestimonial(null)} className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase">
                      Cancel
                    </button>
                    <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                      Save Testimonial
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="divide-y divide-black/10">
              {testimonials.map((t) => (
                <div key={t.id} className="py-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-neutral-900">&ldquo;{t.quote}&rdquo;</p>
                    <span className="text-xs font-mono text-neutral-500 mt-1 block">
                      {t.authorName} • {t.authorRole} • {t.published ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        setEditingTestimonial({
                          id: t.id,
                          quote: t.quote,
                          authorName: t.authorName,
                          authorRole: t.authorRole,
                          published: t.published,
                          isPlaceholder: Boolean(t.isPlaceholder),
                        })
                      }
                      className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTestimonial(t.id)}
                      className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONTACT MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xs space-y-4">
            <h3 className="text-lg font-bold text-neutral-950">Contact Inquiries ({messages.length})</h3>
            {messages.length === 0 ? (
              <p className="text-xs font-mono text-neutral-500 py-8 text-center">No contact messages stored in MongoDB yet.</p>
            ) : (
              <div className="divide-y divide-black/10">
                {messages.map((m) => (
                  <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">{m.subject}</span>
                        {!m.read && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono rounded">NEW</span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-neutral-500">
                        {m.name} ({m.email}) • {new Date(m.createdAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-neutral-700 pt-1 whitespace-pre-line">{m.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggleMessageRead(m)}
                        className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded text-xs font-mono flex items-center gap-1"
                      >
                        {m.read ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Circle className="w-3.5 h-3.5" />}
                        <span>{m.read ? 'Read' : 'Mark Read'}</span>
                      </button>
                      <button
                        onClick={() => handleDeleteMessage(m.id)}
                        className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
                Centralized Profile &amp; Contact Data Source — Synced with MongoDB Atlas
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
