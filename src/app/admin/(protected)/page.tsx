'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  ShieldCheck,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  Profile,
  Project,
  Achievement,
  IntellectualPropertyRecord,
  ExperienceItem,
  SkillCategory,
  Testimonial,
} from '@/types';
import { ProjectImageUploader } from '@/components/admin/ProjectImageUploader';
import { DeleteConfirmationModal } from '@/components/admin/DeleteConfirmationModal';
import { logoutFirebaseClient } from '@/lib/firebase/auth';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'achievements'
  | 'ip'
  | 'journey'
  | 'skills'
  | 'testimonials'
  | 'profile';

const VALID_TABS = new Set<AdminTab>([
  'overview',
  'projects',
  'achievements',
  'ip',
  'journey',
  'skills',
  'testimonials',
  'profile',
]);

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    tagline: '',
    headline: '',
    currentRole: '',
    college: '',
    degree: '',
    graduationYear: 2028,
    cgpa: 8.7,
    location: '',
    internship: '',
    biographyText: '',
    portraitUrl: '',
    resumeUrl: '',
    clientProjectsCount: '10+',
    hackathonWinsCount: '5+',
    patentsCount: '1',
    ipRecordsCount: '2',
    yearsBuildingCount: '3+',
    email: '',
    phoneDisplay: '',
    whatsapp: '',
    linkedin: '',
    github: '',
    instagram: '',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingProfileMedia, setIsUploadingProfileMedia] = useState(false);
  const [profileSaveMsg, setProfileSaveMsg] = useState('');

  const [projects, setProjects] = useState<Project[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [ipRecords, setIpRecords] = useState<IntellectualPropertyRecord[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [skills, setSkills] = useState<SkillCategory[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [isCreatingEntity, setIsCreatingEntity] = useState(false);

  const [editingIpRecord, setEditingIpRecord] = useState<{
    id: string;
    slug: string;
    type: IntellectualPropertyRecord['type'];
    title: string;
    shortTitle: string;
    country: string;
    applicationNumber: string;
    designNumber: string;
    filingDate: string;
    registrationDate: string;
    publicationDate: string;
    certificateIssueDate: string;
    journalNumber: string;
    classNumber: string;
    applicant: string;
    issuingAuthority: string;
    role: string;
    peopleText: string;
    description: string;
    abstract: string;
    relatedProjectId: string;
    coverImageUrl: string;
    documentUrl: string;
    statusLabel: string;
    sortOrder: number;
    published: boolean;
  } | null>(null);
  const [isUploadingIpMedia, setIsUploadingIpMedia] = useState(false);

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
    workingSkillsText: string;
    learningSkillsText: string;
  } | null>(null);

  const [editingTestimonial, setEditingTestimonial] = useState<{
    id: string;
    quote: string;
    authorName: string;
    authorRole: string;
    published: boolean;
    isPlaceholder: boolean;
  } | null>(null);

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
  const [actionToastIsError, setActionToastIsError] = useState(false);

  const router = useRouter();

  const showToast = (msg: string, isError = false) => {
    setActionToastIsError(isError);
    setActionToastMessage(msg);
    if (!isError) {
      router.refresh();
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab') as AdminTab | null;
      if (tabParam && VALID_TABS.has(tabParam)) {
        setActiveTab(tabParam);
      }
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    setIsLoadingData(true);
    setLoadError('');
    try {
      const [profRes, projRes, achRes, ipRes, journeyRes, skillsRes, testRes] = await Promise.all([
        fetch('/api/admin/profile', { cache: 'no-store' }),
        fetch('/api/admin/projects', { cache: 'no-store' }),
        fetch('/api/admin/achievements', { cache: 'no-store' }),
        fetch('/api/admin/intellectual-property', { cache: 'no-store' }),
        fetch('/api/admin/journey', { cache: 'no-store' }),
        fetch('/api/admin/skills', { cache: 'no-store' }),
        fetch('/api/admin/testimonials', { cache: 'no-store' }),
      ]);

      if (
        [profRes, projRes, achRes, ipRes, journeyRes, skillsRes, testRes].some(
          (res) => res.status === 401
        )
      ) {
        router.replace('/admin/login');
        return;
      }

      if (!profRes.ok || !projRes.ok || !achRes.ok) {
        throw new Error('Failed to load core CMS collections from MongoDB Atlas.');
      }

      const [profData, projData, achData, ipData, journeyData, skillsData, testData] =
        await Promise.all([
          profRes.json(),
          projRes.json(),
          achRes.json(),
          ipRes.ok ? ipRes.json() : { ipRecords: [] },
          journeyRes.ok ? journeyRes.json() : { experience: [] },
          skillsRes.ok ? skillsRes.json() : { skills: [] },
          testRes.ok ? testRes.json() : { testimonials: [] },
        ]);

      const p: Profile | null = profData?.profile || null;
      setProfile(p);
      if (p) {
        setProfileForm({
          name: p.name || '',
          tagline: p.tagline || '',
          headline: p.headline || '',
          currentRole: p.currentRole || '',
          college: p.college || '',
          degree: p.degree || '',
          graduationYear: p.graduationYear || 2028,
          cgpa: p.cgpa || 8.7,
          location: p.location || '',
          internship: p.internship || '',
          biographyText: (p.biography || []).join('\n\n'),
          portraitUrl: p.portraitUrl || '',
          resumeUrl: p.resumeUrl || '',
          clientProjectsCount: p.clientProjectsCount || '10+',
          hackathonWinsCount: p.hackathonWinsCount || '5+',
          patentsCount: p.patentsCount || '1',
          ipRecordsCount: p.ipRecordsCount || '2',
          yearsBuildingCount: p.yearsBuildingCount || '3+',
          email: p.contact?.email || p.email || '',
          phoneDisplay: p.contact?.phoneDisplay || '',
          whatsapp: p.contact?.whatsapp || '',
          linkedin: p.contact?.socials?.linkedin || '',
          github: p.contact?.socials?.github || '',
          instagram: p.contact?.socials?.instagram || '',
        });
      }
      setProjects(projData?.projects || []);
      setAchievements(achData?.achievements || []);
      setIpRecords(ipData?.ipRecords || []);
      setExperiences(journeyData?.experience || []);
      setSkills(skillsData?.skills || []);
      setTestimonials(testData?.testimonials || []);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load Admin Dashboard data.');
    } finally {
      setIsLoadingData(false);
    }
  }, [router]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleConfirmDelete = async () => {
    const { entityType, entityId } = deleteModalState;
    if (!entityId) return;

    setIsDeletingEntity(true);
    setActionToastMessage('');
    try {
      const endpoint =
        entityType === 'PROJECT'
          ? `/api/admin/projects/${entityId}`
          : `/api/admin/achievements/${entityId}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `Failed to delete ${entityType.toLowerCase()}`);
      }

      if (entityType === 'PROJECT') {
        setProjects((prev) => prev.filter((p) => p.id !== entityId));
        showToast('PROJECT DELETED SUCCESSFULLY');
      } else {
        setAchievements((prev) => prev.filter((a) => a.id !== entityId));
        showToast('ACHIEVEMENT DELETED SUCCESSFULLY');
      }

      setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
    } finally {
      setIsDeletingEntity(false);
    }
  };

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
        shortDescription: 'Draft project summary.',
        fullDescription: '',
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create project');
      router.push(`/admin/projects/${id}/edit`);
    } catch (err: any) {
      showToast(`ERROR: ${err.message || 'Could not create project'}`, true);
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create achievement');
      router.push(`/admin/achievements/${id}/edit`);
    } catch (err: any) {
      showToast(`ERROR: ${err.message || 'Could not create achievement'}`, true);
    } finally {
      setIsCreatingEntity(false);
    }
  };

  const handleSaveIpRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIpRecord) return;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(editingIpRecord.slug.trim())) {
      showToast('ERROR: IP slug must contain lowercase letters, numbers, and hyphens only.', true);
      return;
    }

    const payload: IntellectualPropertyRecord = {
      id: editingIpRecord.id,
      slug: editingIpRecord.slug.trim().toLowerCase(),
      type: editingIpRecord.type,
      title: editingIpRecord.title.trim(),
      shortTitle: editingIpRecord.shortTitle.trim() || editingIpRecord.title.trim(),
      country: editingIpRecord.country.trim() || 'India',
      applicationNumber: editingIpRecord.applicationNumber.trim() || undefined,
      designNumber: editingIpRecord.designNumber.trim() || undefined,
      filingDate: editingIpRecord.filingDate.trim() || undefined,
      registrationDate: editingIpRecord.registrationDate.trim() || undefined,
      publicationDate: editingIpRecord.publicationDate.trim() || undefined,
      certificateIssueDate: editingIpRecord.certificateIssueDate.trim() || undefined,
      journalNumber: editingIpRecord.journalNumber.trim() || undefined,
      classNumber: editingIpRecord.classNumber.trim() || undefined,
      applicant: editingIpRecord.applicant.trim() || undefined,
      issuingAuthority: editingIpRecord.issuingAuthority.trim() || undefined,
      role: editingIpRecord.role.trim(),
      people: editingIpRecord.peopleText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      description: editingIpRecord.description.trim(),
      abstract: editingIpRecord.abstract.trim() || undefined,
      relatedProjectId: editingIpRecord.relatedProjectId.trim() || undefined,
      coverImageUrl: editingIpRecord.coverImageUrl.trim() || undefined,
      documentUrl: editingIpRecord.documentUrl.trim() || undefined,
      statusLabel: editingIpRecord.statusLabel.trim(),
      featured: true,
      sortOrder: Number(editingIpRecord.sortOrder) || 1,
      published: editingIpRecord.published,
    };

    const res = await fetch('/api/admin/intellectual-property', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ipRecord: payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to save IP record'}`, true);
      return;
    }

    setIpRecords((prev) => {
      const exists = prev.some((x) => x.id === data.ipRecord.id);
      const next = exists
        ? prev.map((x) => (x.id === data.ipRecord.id ? data.ipRecord : x))
        : [...prev, data.ipRecord];
      return next.sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setEditingIpRecord(null);
    showToast('INTELLECTUAL PROPERTY RECORD SAVED TO MONGODB ATLAS');
  };

  const handleIpMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaType: 'cover' | 'document'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingIpRecord) return;
    setIsUploadingIpMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entityType', 'intellectual-property');
      formData.append('entityId', editingIpRecord.id);
      formData.append('mediaType', mediaType);

      const res = await fetch('/api/admin/media/upload', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'IP upload failed');

      setEditingIpRecord((prev) =>
        prev
          ? {
              ...prev,
              ...(mediaType === 'cover'
                ? { coverImageUrl: data.media.url }
                : { documentUrl: data.media.url }),
            }
          : null
      );
      showToast(`✓ ${mediaType === 'cover' ? 'Image' : 'Document'} uploaded to GridFS`);
    } catch (err: any) {
      showToast(`ERROR: ${err.message}`, true);
    } finally {
      setIsUploadingIpMedia(false);
      e.target.value = '';
    }
  };

  const handleDeleteIpRecord = async (record: IntellectualPropertyRecord) => {
    if (!confirm(`Delete intellectual property record "${record.title}" permanently?`)) return;
    const res = await fetch(`/api/admin/intellectual-property?id=${encodeURIComponent(record.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to delete IP record'}`, true);
      return;
    }
    setIpRecords((prev) => prev.filter((x) => x.id !== record.id));
    showToast('INTELLECTUAL PROPERTY RECORD DELETED');
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone) return;
    setActionToastMessage('');
    const payload: ExperienceItem = {
      id: editingMilestone.id,
      year: editingMilestone.year.trim(),
      role: editingMilestone.role.trim(),
      organization: editingMilestone.organization.trim(),
      location: editingMilestone.location.trim(),
      description: editingMilestone.description.trim(),
      technologies: editingMilestone.technologiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      achievements: editingMilestone.achievementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      type: editingMilestone.type,
      sortOrder: Number(editingMilestone.sortOrder) || 1,
    };
    const res = await fetch('/api/admin/journey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to save milestone'}`, true);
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
    showToast('JOURNEY MILESTONE SAVED');
  };

  const handleDeleteMilestone = async (item: ExperienceItem) => {
    if (!confirm(`Delete milestone "${item.role}"?`)) return;
    const res = await fetch(`/api/admin/journey?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to delete milestone'}`, true);
      return;
    }
    setExperiences((prev) => prev.filter((x) => x.id !== item.id));
    showToast('JOURNEY MILESTONE DELETED');
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkill) return;
    const workingSkills = editingSkill.workingSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const learningSkills = editingSkill.learningSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const skillsList = Array.from(new Set([...workingSkills, ...learningSkills]));

    if (skillsList.length === 0) {
      showToast('ERROR: Please enter at least one skill.', true);
      return;
    }

    const payload: SkillCategory = {
      id: editingSkill.id,
      number: editingSkill.number.trim(),
      categoryName: editingSkill.categoryName.trim(),
      workingSkills,
      learningSkills,
      skills: skillsList,
    };
    const res = await fetch('/api/admin/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to save skill category'}`, true);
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
    showToast('SKILL CATEGORY SAVED');
  };

  const handleDeleteSkill = async (cat: SkillCategory) => {
    if (!confirm(`Delete skill category "${cat.categoryName}"?`)) return;
    const res = await fetch(`/api/admin/skills?id=${encodeURIComponent(cat.id)}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to delete skill category'}`, true);
      return;
    }
    setSkills((prev) => prev.filter((x) => x.id !== cat.id));
    showToast('SKILL CATEGORY DELETED');
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    const res = await fetch('/api/admin/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingTestimonial),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to save testimonial'}`, true);
      return;
    }
    setTestimonials((prev) => {
      const exists = prev.some((x) => x.id === data.testimonial.id);
      return exists
        ? prev.map((x) => (x.id === data.testimonial.id ? data.testimonial : x))
        : [...prev, data.testimonial];
    });
    setEditingTestimonial(null);
    showToast('TESTIMONIAL SAVED');
  };

  const handleDeleteTestimonial = async (t: Testimonial) => {
    if (!confirm(`Delete testimonial from "${t.authorName}"?`)) return;
    const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(t.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(`ERROR: ${data.error || 'Failed to delete testimonial'}`, true);
      return;
    }
    setTestimonials((prev) => prev.filter((x) => x.id !== t.id));
    showToast('TESTIMONIAL DELETED');
  };

  const handleUploadProfileFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaType: 'profile' | 'resume'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingProfileMedia(true);
    setProfileSaveMsg('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entityType', 'profile');
      formData.append('mediaType', mediaType);

      const res = await fetch('/api/admin/media/upload', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setProfileForm((prev) => ({
        ...prev,
        ...(mediaType === 'resume'
          ? { resumeUrl: data.media.url }
          : { portraitUrl: data.media.url }),
      }));
      setProfileSaveMsg(
        `✓ Uploaded ${mediaType === 'resume' ? 'Resume PDF' : 'Profile Photo'} to GridFS!`
      );
      router.refresh();
    } catch (err: any) {
      setProfileSaveMsg(`Failed to upload media: ${err.message}`);
    } finally {
      setIsUploadingProfileMedia(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      setProfileSaveMsg('Failed to save profile: Full name is required.');
      return;
    }
    setIsSavingProfile(true);
    setProfileSaveMsg('');
    try {
      const phoneDigits = profileForm.phoneDisplay.replace(/[^\d+]/g, '');
      const rawWhatsapp = profileForm.whatsapp.replace(/[^\d]/g, '');
      const biography = profileForm.biographyText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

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
          name: profileForm.name.trim(),
          tagline: profileForm.tagline.trim(),
          headline: profileForm.headline.trim(),
          currentRole: profileForm.currentRole.trim(),
          college: profileForm.college.trim(),
          degree: profileForm.degree.trim(),
          graduationYear: Number(profileForm.graduationYear) || 2028,
          cgpa: Number(profileForm.cgpa),
          location: profileForm.location.trim(),
          internship: profileForm.internship.trim(),
          biography,
          portraitUrl: profileForm.portraitUrl.trim(),
          lifestyleImageUrl: profileForm.portraitUrl.trim(),
          resumeUrl: profileForm.resumeUrl.trim(),
          clientProjectsCount: profileForm.clientProjectsCount.trim(),
          hackathonWinsCount: profileForm.hackathonWinsCount.trim(),
          patentsCount: profileForm.patentsCount.trim(),
          ipRecordsCount: profileForm.ipRecordsCount.trim(),
          yearsBuildingCount: profileForm.yearsBuildingCount.trim(),
          email: profileForm.email.trim(),
          contact: updatedContact,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save profile');
      }

      setProfile(data.profile);
      setProfileSaveMsg('Profile, Credentials & Contact Information Saved to MongoDB Atlas!');
      router.refresh();
    } catch (err: any) {
      setProfileSaveMsg(`Failed to save profile: ${err.message || err}`);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logoutFirebaseClient();
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const navItems: { id: AdminTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects CMS', icon: FolderGit2 },
    { id: 'achievements', label: 'Achievements CMS', icon: Award },
    { id: 'ip', label: 'Intellectual Property', icon: ShieldCheck },
    { id: 'journey', label: 'Journey Timeline', icon: Clock },
    { id: 'skills', label: 'Skills Matrix', icon: Wrench },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquare },
    { id: 'profile', label: 'Profile CMS', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-neutral-900 flex flex-col md:flex-row select-none">
      {/* Sidebar Navigation (Desktop & Tablet md+) */}
      <aside className="w-64 bg-[#090909] text-white flex-col justify-between p-6 shrink-0 hidden md:flex">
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
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                    isActive ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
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
      <main className="flex-1 p-4 sm:p-6 md:p-10 overflow-y-auto min-w-0">
        {/* Mobile Navigation Strip */}
        <div className="md:hidden mb-6 space-y-3 pb-4 border-b border-black/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-black text-white font-mono font-bold flex items-center justify-center text-xs">
                MB
              </div>
              <span className="text-xs font-mono font-bold uppercase">PORTFOLIO CMS</span>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/admin/homepage" className="px-2.5 py-1 bg-white border border-black/15 rounded text-[11px] font-mono">
                Homepage
              </Link>
              <button onClick={handleLogout} className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-[11px] font-mono">
                Logout
              </button>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold whitespace-nowrap ${
                  activeTab === item.id ? 'bg-black text-white' : 'bg-white border border-black/10 text-neutral-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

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
              className="px-4 py-2 border border-black/20 text-neutral-900 bg-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-50 flex items-center gap-1.5 shadow-sm"
            >
              <Database className="w-3.5 h-3.5 text-blue-600" />
              <span>SYSTEM STATUS</span>
            </Link>

            <Link
              href="/"
              target="_blank"
              className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase hover:bg-neutral-800 flex items-center gap-1.5 shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Site</span>
            </Link>
          </div>
        </div>

        {actionToastMessage && (
          <div
            className={`p-3.5 border text-xs font-mono rounded-lg mb-6 flex items-center justify-between ${
              actionToastIsError
                ? 'bg-red-100 border-red-300 text-red-950'
                : 'bg-emerald-100 border-emerald-300 text-emerald-950'
            }`}
          >
            <span>{actionToastMessage}</span>
            <button onClick={() => setActionToastMessage('')} className="font-bold">
              ×
            </button>
          </div>
        )}

        {loadError && (
          <div className="p-4 bg-red-100 border border-red-300 text-red-950 text-xs font-mono rounded-lg mb-6 flex items-center justify-between gap-3">
            <span>{loadError}</span>
            <button
              onClick={loadAdminData}
              className="px-3 py-1 bg-red-900 text-white rounded flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isLoadingData ? (
          <div className="bg-white rounded-xl border border-black/10 p-12 text-center font-mono text-xs text-neutral-500">
            Loading MongoDB Atlas CMS data...
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-xl border border-black/10 shadow-sm">
                    <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                      Published Projects
                    </span>
                    <span className="text-4xl font-extrabold font-mono text-neutral-950">
                      {projects.filter((p) => p.published !== false).length}
                    </span>
                  </div>

                  <div className="bg-white p-6 rounded-xl border border-black/10 shadow-sm">
                    <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                      Achievements
                    </span>
                    <span className="text-4xl font-extrabold font-mono text-neutral-950">
                      {achievements.length}
                    </span>
                  </div>

                  <div className="bg-white p-6 rounded-xl border border-black/10 shadow-sm">
                    <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                      IP Records
                    </span>
                    <span className="text-4xl font-extrabold font-mono text-neutral-950">
                      {ipRecords.length}
                    </span>
                  </div>

                  <div className="bg-white p-6 rounded-xl border border-black/10 shadow-sm">
                    <span className="text-xs font-mono uppercase text-neutral-400 block mb-1">
                      Academic CGPA
                    </span>
                    <span className="text-4xl font-extrabold font-mono text-neutral-950">
                      {profile?.cgpa || 8.7}
                    </span>
                  </div>
                </div>

                {/* Projects Summary */}
                <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold text-neutral-950">Active Projects Summary</h3>
                    <button
                      onClick={() => setActiveTab('projects')}
                      className="text-xs font-mono font-bold text-neutral-700 hover:text-black underline"
                    >
                      Manage Projects →
                    </button>
                  </div>
                  {projects.length === 0 ? (
                    <p className="text-xs font-mono text-neutral-500 py-4">No projects found in MongoDB yet.</p>
                  ) : (
                    <div className="divide-y divide-black/5">
                      {projects.map((p) => (
                        <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <div className="min-w-0">
                            <span className="font-bold text-neutral-900">{p.title}</span>
                            <span className="text-neutral-500 ml-2">({p.category})</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="px-2 py-0.5 bg-neutral-100 border border-black/10 rounded text-[10px]">
                              {p.status}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                p.published !== false
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {p.published !== false ? 'Published' : 'Draft'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PROJECTS TAB */}
            {activeTab === 'projects' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm space-y-6">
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

                {projects.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">
                    No projects in database yet. Click &ldquo;Add New Project&rdquo; to create one.
                  </p>
                ) : (
                  <div className="divide-y divide-black/10 space-y-4">
                    {projects.map((p) => {
                      const isEditing = editingProjectId === p.id;
                      return (
                        <div key={p.id} className="pt-4 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2 flex-wrap">
                                <span>{p.title}</span>
                                <span
                                  className={`px-2 py-0.5 text-[10px] font-mono rounded ${
                                    p.published !== false
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {p.published !== false ? 'Published' : 'Draft'}
                                </span>
                                {p.featured && (
                                  <span className="px-2 py-0.5 bg-neutral-900 text-white text-[10px] font-mono rounded">
                                    Featured
                                  </span>
                                )}
                              </h4>
                              <span className="text-xs font-mono text-neutral-500">
                                {p.category} • {p.status} • /{p.slug}
                              </span>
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
                                onClick={() =>
                                  setDeleteModalState({
                                    isOpen: true,
                                    entityType: 'PROJECT',
                                    entityId: p.id,
                                    entityTitle: p.title,
                                  })
                                }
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
                )}
              </div>
            )}

            {/* ACHIEVEMENTS TAB */}
            {activeTab === 'achievements' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6 border-b border-black/10 pb-4">
                  <h3 className="text-lg font-bold text-neutral-950">
                    Achievements &amp; Recognitions ({achievements.length})
                  </h3>
                  <button
                    onClick={handleCreateAchievement}
                    disabled={isCreatingEntity}
                    className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isCreatingEntity ? 'Creating...' : 'Add Achievement'}</span>
                  </button>
                </div>

                {achievements.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">No achievements saved yet.</p>
                ) : (
                  <div className="divide-y divide-black/10">
                    {achievements.map((a) => (
                      <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-neutral-900">{a.title}</h4>
                          <span className="text-xs font-mono text-neutral-500">
                            {a.organizer} • {a.result} ({a.date})
                          </span>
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
                            onClick={() =>
                              setDeleteModalState({
                                isOpen: true,
                                entityType: 'ACHIEVEMENT',
                                entityId: a.id,
                                entityTitle: a.title,
                              })
                            }
                            className="px-3 py-1.5 bg-white border border-red-200 text-red-700 hover:border-red-400 hover:bg-red-50 rounded text-xs font-mono font-bold uppercase flex items-center gap-1.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>DELETE</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* INTELLECTUAL PROPERTY TAB */}
            {activeTab === 'ip' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-black/10 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-neutral-950">
                      Intellectual Property &amp; Designs ({ipRecords.length})
                    </h3>
                    <p className="text-xs font-mono text-neutral-500">
                      Manage published patent applications and registered industrial designs separately from hackathon awards.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const suffix = Date.now().toString(36);
                      setEditingIpRecord({
                        id: `ip-${suffix}`,
                        slug: `ip-record-${suffix}`,
                        type: 'Patent Application',
                        title: '',
                        shortTitle: '',
                        country: 'India',
                        applicationNumber: '',
                        designNumber: '',
                        filingDate: '',
                        registrationDate: '',
                        publicationDate: '',
                        certificateIssueDate: '',
                        journalNumber: '',
                        classNumber: '',
                        applicant: 'Mohanasundaram B',
                        issuingAuthority: 'The Patent Office, Government of India',
                        role: '',
                        peopleText: 'Mohanasundaram B',
                        description: '',
                        abstract: '',
                        relatedProjectId: '',
                        coverImageUrl: '',
                        documentUrl: '',
                        statusLabel: 'Published Patent Application',
                        sortOrder: ipRecords.length + 1,
                        published: true,
                      });
                    }}
                    className="px-4 py-2 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase flex items-center gap-1.5 hover:bg-neutral-800"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add IP Record</span>
                  </button>
                </div>

                {editingIpRecord && (
                  <form onSubmit={handleSaveIpRecord} className="p-6 bg-neutral-50 border border-black/15 rounded-xl space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">IP Type *</label>
                        <select
                          value={editingIpRecord.type}
                          onChange={(e) =>
                            setEditingIpRecord({
                              ...editingIpRecord,
                              type: e.target.value as IntellectualPropertyRecord['type'],
                            })
                          }
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono bg-white"
                        >
                          <option value="Patent Application">Patent Application</option>
                          <option value="Registered Design">Registered Design</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">URL Slug *</label>
                        <input
                          required
                          value={editingIpRecord.slug}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, slug: e.target.value.toLowerCase() })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">Status Label *</label>
                        <input
                          required
                          value={editingIpRecord.statusLabel}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, statusLabel: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">Official Title *</label>
                        <input
                          required
                          value={editingIpRecord.title}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, title: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">Owner / Applicant</label>
                        <input
                          value={editingIpRecord.applicant}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, applicant: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Patent Application No.
                        </label>
                        <input
                          placeholder="e.g. 202541061145 A"
                          value={editingIpRecord.applicationNumber}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, applicationNumber: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Design Registration No. &amp; Class
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="466085-001"
                            value={editingIpRecord.designNumber}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, designNumber: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                          />
                          <input
                            placeholder="Class 10-05"
                            value={editingIpRecord.classNumber}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, classNumber: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Filed / Registered Date
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="Filed (26 June 2025)"
                            value={editingIpRecord.filingDate}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, filingDate: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs"
                          />
                          <input
                            placeholder="Reg. (17 July 2025)"
                            value={editingIpRecord.registrationDate}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, registrationDate: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Published / Certificate Date
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="Pub. (11 July 2025)"
                            value={editingIpRecord.publicationDate}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, publicationDate: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs"
                          />
                          <input
                            placeholder="Cert. (19 Jan 2026)"
                            value={editingIpRecord.certificateIssueDate}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, certificateIssueDate: e.target.value })}
                            className="px-3 py-2 border border-black/15 rounded text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Publication Journal / Authority
                        </label>
                        <input
                          placeholder="Patent Office Journal No. 28/2025"
                          value={editingIpRecord.journalNumber}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, journalNumber: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Role / Legal Distinction
                        </label>
                        <input
                          required
                          placeholder="First inventor — published patent application"
                          value={editingIpRecord.role}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, role: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                        Description *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={editingIpRecord.description}
                        onChange={(e) => setEditingIpRecord({ ...editingIpRecord, description: e.target.value })}
                        className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                          Inventors / Named People (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={editingIpRecord.peopleText}
                          onChange={(e) => setEditingIpRecord({ ...editingIpRecord, peopleText: e.target.value })}
                          className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                        />
                      </div>

                      <div className="space-y-3">
                        <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600">
                          Certificate / Document Uploads (GridFS)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <label className="px-3 py-2 bg-white border border-black/20 rounded text-xs font-mono cursor-pointer hover:bg-neutral-100 inline-flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploadingIpMedia ? 'Uploading...' : 'Upload Card Image'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              onChange={(e) => handleIpMediaUpload(e, 'cover')}
                              disabled={isUploadingIpMedia}
                              className="hidden"
                            />
                          </label>
                          <label className="px-3 py-2 bg-white border border-black/20 rounded text-xs font-mono cursor-pointer hover:bg-neutral-100 inline-flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploadingIpMedia ? 'Uploading...' : 'Upload Certificate PDF/Image'}</span>
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              onChange={(e) => handleIpMediaUpload(e, 'document')}
                              disabled={isUploadingIpMedia}
                              className="hidden"
                            />
                          </label>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-mono pt-1">
                          <input
                            type="checkbox"
                            checked={editingIpRecord.published}
                            onChange={(e) => setEditingIpRecord({ ...editingIpRecord, published: e.target.checked })}
                          />
                          <span>Published on Public Portfolio</span>
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingIpRecord(null)}
                        className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="px-5 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                        Save IP Record
                      </button>
                    </div>
                  </form>
                )}

                {ipRecords.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">No IP records in database yet.</p>
                ) : (
                  <div className="divide-y divide-black/10">
                    {ipRecords.map((ip) => (
                      <div key={ip.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 bg-neutral-900 text-white text-[10px] font-mono uppercase rounded">
                              {ip.type}
                            </span>
                            <span className="text-xs font-mono text-neutral-500">
                              {ip.applicationNumber ? `App No: ${ip.applicationNumber}` : `Design No: ${ip.designNumber}`}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-neutral-900">{ip.title}</h4>
                          <p className="text-xs font-mono text-neutral-500 mt-0.5">
                            {ip.filingDate ? `Filed ${ip.filingDate}` : `Registered ${ip.registrationDate}`} •{' '}
                            {ip.publicationDate ? `Published ${ip.publicationDate}` : `Cert ${ip.certificateIssueDate}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={`/intellectual-property/${ip.slug}`}
                            target="_blank"
                            className="px-3 py-1.5 border border-black/15 rounded text-xs font-mono hover:bg-neutral-100"
                          >
                            View ↗
                          </Link>
                          <button
                            onClick={() =>
                              setEditingIpRecord({
                                id: ip.id,
                                slug: ip.slug,
                                type: ip.type,
                                title: ip.title,
                                shortTitle: ip.shortTitle || '',
                                country: ip.country || 'India',
                                applicationNumber: ip.applicationNumber || '',
                                designNumber: ip.designNumber || '',
                                filingDate: ip.filingDate || '',
                                registrationDate: ip.registrationDate || '',
                                publicationDate: ip.publicationDate || '',
                                certificateIssueDate: ip.certificateIssueDate || '',
                                journalNumber: ip.journalNumber || '',
                                classNumber: ip.classNumber || '',
                                applicant: ip.applicant || '',
                                issuingAuthority: ip.issuingAuthority || '',
                                role: ip.role || '',
                                peopleText: (ip.people || []).join('\n'),
                                description: ip.description || '',
                                abstract: ip.abstract || '',
                                relatedProjectId: ip.relatedProjectId || '',
                                coverImageUrl: ip.coverImageUrl || '',
                                documentUrl: ip.documentUrl || '',
                                statusLabel: ip.statusLabel || '',
                                sortOrder: ip.sortOrder ?? 1,
                                published: ip.published !== false,
                              })
                            }
                            className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteIpRecord(ip)}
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

            {/* JOURNEY TIMELINE TAB */}
            {activeTab === 'journey' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-black/10 pb-4">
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
                        onChange={(e) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            type: e.target.value as ExperienceItem['type'],
                          })
                        }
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
                        onChange={(e) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            sortOrder: Number(e.target.value) || 1,
                          })
                        }
                        className="px-3 py-2 border border-black/15 rounded text-xs font-mono"
                      />
                      <input
                        placeholder="Technologies (comma-separated)"
                        value={editingMilestone.technologiesText}
                        onChange={(e) =>
                          setEditingMilestone({ ...editingMilestone, technologiesText: e.target.value })
                        }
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
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, achievementsText: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMilestone(null)}
                        className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                        Save Milestone
                      </button>
                    </div>
                  </form>
                )}

                {experiences.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">No journey milestones found yet.</p>
                ) : (
                  <div className="divide-y divide-black/10">
                    {experiences.map((e) => (
                      <div key={e.id} className="py-4 flex items-center justify-between gap-4">
                        <div>
                          <h4 className="text-sm font-bold text-neutral-900">{e.role}</h4>
                          <span className="text-xs font-mono text-neutral-500">
                            {e.year} • {e.organization} • #{e.sortOrder}
                          </span>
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
                            onClick={() => handleDeleteMilestone(e)}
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

            {/* SKILLS MATRIX TAB */}
            {activeTab === 'skills' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-black/10 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-neutral-950">Skills Matrix ({skills.length})</h3>
                    <p className="text-xs font-mono text-neutral-500">
                      Distinguish Working Proficiency from Currently Learning technologies cleanly without fabricated percentages.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setEditingSkill({
                        id: `skill-${Date.now().toString(36)}`,
                        number: String(skills.length + 1).padStart(2, '0'),
                        categoryName: '',
                        workingSkillsText: '',
                        learningSkillsText: '',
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
                    <div>
                      <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                        Working Proficiency Technologies (comma-separated)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="HTML5, CSS3, JavaScript, React, Next.js, TypeScript, Tailwind CSS"
                        value={editingSkill.workingSkillsText}
                        onChange={(e) => setEditingSkill({ ...editingSkill, workingSkillsText: e.target.value })}
                        className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono font-bold uppercase text-neutral-600 mb-1">
                        Currently Learning Technologies (comma-separated)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="GSAP, Docker"
                        value={editingSkill.learningSkillsText}
                        onChange={(e) => setEditingSkill({ ...editingSkill, learningSkillsText: e.target.value })}
                        className="w-full px-3 py-2 border border-black/15 rounded text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSkill(null)}
                        className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                        Save Category
                      </button>
                    </div>
                  </form>
                )}

                {skills.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">No skill categories configured yet.</p>
                ) : (
                  <div className="divide-y divide-black/10">
                    {skills.map((cat) => {
                      const working = cat.workingSkills || cat.skills || [];
                      const learning = cat.learningSkills || [];
                      return (
                        <div key={cat.id} className="py-4 flex items-center justify-between gap-4">
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-neutral-900">
                              <span className="font-mono text-neutral-400 mr-2">{cat.number}</span>
                              {cat.categoryName}
                            </h4>
                            <p className="text-xs font-mono text-neutral-700">
                              <span className="text-neutral-400">Working:</span> {working.join(' • ') || 'None'}
                            </p>
                            {learning.length > 0 && (
                              <p className="text-xs font-mono text-amber-800">
                                <span className="text-amber-600">Learning:</span> {learning.join(' • ')}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                setEditingSkill({
                                  id: cat.id,
                                  number: cat.number,
                                  categoryName: cat.categoryName,
                                  workingSkillsText: (cat.workingSkills || cat.skills || []).join(', '),
                                  learningSkillsText: (cat.learningSkills || []).join(', '),
                                })
                              }
                              className="p-2 text-neutral-600 hover:text-black rounded bg-neutral-100"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSkill(cat)}
                              className="p-2 text-red-600 hover:text-red-800 rounded bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TESTIMONIALS TAB */}
            {activeTab === 'testimonials' && (
              <div className="bg-white rounded-xl border border-black/10 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-black/10 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-neutral-950">Testimonials ({testimonials.length})</h3>
                    <p className="text-xs font-mono text-neutral-500">
                      Only verified, non-placeholder published testimonials display on the public website.
                    </p>
                  </div>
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
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-xs font-mono">
                          <input
                            type="checkbox"
                            checked={editingTestimonial.published}
                            onChange={(e) =>
                              setEditingTestimonial({ ...editingTestimonial, published: e.target.checked })
                            }
                          />
                          <span>Published</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs font-mono">
                          <input
                            type="checkbox"
                            checked={editingTestimonial.isPlaceholder}
                            onChange={(e) =>
                              setEditingTestimonial({ ...editingTestimonial, isPlaceholder: e.target.checked })
                            }
                          />
                          <span>Placeholder Draft (Hidden Publicly)</span>
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTestimonial(null)}
                          className="px-4 py-2 border border-black/15 rounded text-xs font-mono uppercase"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 bg-black text-white rounded text-xs font-mono uppercase font-bold">
                          Save Testimonial
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {testimonials.length === 0 ? (
                  <p className="text-xs font-mono text-neutral-500 py-8 text-center">No testimonials found.</p>
                ) : (
                  <div className="divide-y divide-black/10">
                    {testimonials.map((t) => (
                      <div key={t.id} className="py-4 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm text-neutral-900">&ldquo;{t.quote}&rdquo;</p>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500 mt-1">
                            <span>
                              {t.authorName} • {t.authorRole}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                t.published && !t.isPlaceholder
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {t.isPlaceholder ? 'Placeholder Draft' : t.published ? 'Published Live' : 'Hidden'}
                            </span>
                          </div>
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
                            onClick={() => handleDeleteTestimonial(t)}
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
            {activeTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-sm space-y-8">
                <div>
                  <h3 className="text-lg font-bold text-neutral-950 border-b border-black/10 pb-4 uppercase tracking-tight">
                    Edit Profile &amp; Credentials CMS
                  </h3>
                  <p className="text-xs font-mono text-neutral-500 mt-2">
                    Centralized Identity, Education, Resume &amp; Contact Data — Synced with MongoDB Atlas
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

                <div>
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 mb-4">
                    Identity &amp; Academics
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Current Role / Title
                      </label>
                      <input
                        type="text"
                        value={profileForm.currentRole}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, currentRole: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Tagline
                      </label>
                      <input
                        type="text"
                        value={profileForm.tagline}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, tagline: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Location
                      </label>
                      <input
                        type="text"
                        value={profileForm.location}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, location: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Graduation Year
                      </label>
                      <input
                        type="number"
                        value={profileForm.graduationYear}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, graduationYear: parseInt(e.target.value, 10) || 2028 }))
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, cgpa: parseFloat(e.target.value) || 0 }))
                        }
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Headline Summary
                      </label>
                      <textarea
                        rows={2}
                        value={profileForm.headline}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, headline: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                        Biography Paragraphs (Separate paragraphs with blank line)
                      </label>
                      <textarea
                        rows={5}
                        value={profileForm.biographyText}
                        onChange={(e) => setProfileForm((prev) => ({ ...prev, biographyText: e.target.value }))}
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                {/* PROFILE MEDIA & RESUME */}
                <div className="pt-6 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase">
                      Profile Photo URL
                    </label>
                    <input
                      type="text"
                      value={profileForm.portraitUrl}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, portraitUrl: e.target.value }))}
                      className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-black/20 rounded text-xs font-mono cursor-pointer hover:bg-neutral-50">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingProfileMedia ? 'Uploading...' : 'Upload Portrait to GridFS'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => handleUploadProfileFile(e, 'profile')}
                        disabled={isUploadingProfileMedia}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-mono font-semibold text-neutral-700 uppercase">
                      Resume PDF URL
                    </label>
                    <input
                      type="text"
                      value={profileForm.resumeUrl}
                      onChange={(e) => setProfileForm((prev) => ({ ...prev, resumeUrl: e.target.value }))}
                      className="w-full px-3 py-2 border border-black/15 rounded text-xs font-mono"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-black/20 rounded text-xs font-mono cursor-pointer hover:bg-neutral-50">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingProfileMedia ? 'Uploading...' : 'Upload Resume PDF to GridFS'}</span>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => handleUploadProfileFile(e, 'resume')}
                        disabled={isUploadingProfileMedia}
                        className="hidden"
                      />
                    </label>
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                        className="w-full px-4 py-2.5 border border-black/15 rounded text-sm font-mono"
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
                    {isSavingProfile ? 'SAVING...' : 'SAVE PROFILE & CONTACT INFORMATION'}
                  </button>
                </div>
              </form>
            )}
          </>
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
