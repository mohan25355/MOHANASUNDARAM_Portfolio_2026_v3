import {
  Profile,
  SkillCategory,
  Project,
  Achievement,
  IntellectualPropertyRecord,
} from '@/types';

export interface AboutFaqItem {
  question: string;
  answer: string;
}

export function buildAboutFaqItems(params: {
  profile: Profile;
  skills: SkillCategory[];
  projects: Project[];
  achievements: Achievement[];
  ipRecords: IntellectualPropertyRecord[];
}): AboutFaqItem[] {
  const { profile, skills, projects, achievements, ipRecords } = params;

  const techList = skills
    .map((c) => `${c.categoryName}: ${(c.workingSkills || c.skills || []).join(', ')}`)
    .join('; ');
  const projectNames = projects.map((p) => `${p.title} (${p.category})`).join(', ');
  const hackathonList = achievements
    .filter((a) => a.category === 'Hackathons')
    .map((a) => `${a.eventName} — ${a.result} (${a.organizer})`)
    .join('; ');
  const ipSummary = ipRecords
    .map((ip) =>
      ip.type === 'Patent Application'
        ? `${ip.title} — Published Patent Application No. ${ip.applicationNumber} (Filed ${ip.filingDate}, Published ${ip.publicationDate}, ${ip.journalNumber}, First inventor: Mohanasundaram B)`
        : `${ip.title} — Registered Design No. ${ip.designNumber} (Registered ${ip.registrationDate}, Certificate issued ${ip.certificateIssueDate}, Class ${ip.classNumber}, Owner/Applicant: ${ip.applicant || 'Mohanasundaram B'})`
    )
    .join('; ');

  const aiProjectNames = projects
    .filter((p) => p.category === 'AI / ML' || /ai|vision|learning|forecasting/i.test(p.title))
    .map((p) => `${p.title} (${p.status})`)
    .join(', ');

  return [
    {
      question: 'Who is Mohanasundaram B?',
      answer: `${profile.name} is a ${profile.degree} student (Class of ${profile.graduationYear}, CGPA ${profile.cgpa}) at ${profile.college} in ${profile.location}, and a Software Engineer, AI Developer, and Full-Stack Builder.`,
    },
    {
      question: "What are Mohanasundaram's technical skills?",
      answer:
        techList ||
        'HTML5, CSS3, JavaScript, React, Next.js, TypeScript, Tailwind CSS, Node.js, REST APIs, Python, MongoDB, Firebase, Computer Vision, and Git/GitHub.',
    },
    {
      question: 'What projects has Mohanasundaram developed?',
      answer:
        projectNames ||
        'EcoVision AI, AI Electricity Load Forecasting System, AI Crop Disease Prediction, Smart 4-DOF Robotic Crane, Trend Hunters Digital Platform, Dine Fine Smart Menu, and Touristo Travel Platform.',
    },
    {
      question: 'What AI and machine learning projects has he built?',
      answer:
        aiProjectNames ||
        'EcoVision AI (CNN-based leaf plant identification and crop diagnostics, Indian Patent Application No. 202541061145 A), AI Electricity Load Forecasting System (time-series grid load prediction), and AI Crop Disease Prediction (MobileNetV2 pathology analyzer).',
    },
    {
      question: 'What hackathon awards has he received?',
      answer:
        hackathonList ||
        "VELAAN AI 2026 National Hackathon — 2nd Prize (National Agricultural Technology Forum); CODEFEST '26 International Hackathon — 3rd Prize (Arunai Engineering College); Puduvai Youth Fest 2026 AI Hackathon — 3rd Prize (Government Youth Forum & Tech Association).",
    },
    {
      question: 'What intellectual property has he registered or filed?',
      answer:
        ipSummary ||
        'EcoVision AI published patent application No. 202541061145 A (filed 26 June 2025, published 11 July 2025, Patent Office Journal No. 28/2025, first inventor Mohanasundaram B) and Anti-Malpractice Paper Detection Device registered design No. 466085-001 (registered 17 July 2025, certificate issued 19 January 2026, Class 10-05, owner/applicant Mohanasundaram B).',
    },
    {
      question: 'Is Mohanasundaram available for internships?',
      answer:
        'Yes. Mohanasundaram B is open to software engineering internships, full-stack web development roles (Next.js/React/Node.js), applied AI & computer vision engineering teams, and startup product collaborations.',
    },
    {
      question: 'How can someone contact Mohanasundaram?',
      answer: `You can contact Mohanasundaram B directly by email at ${profile.contact.email}, through the contact form at /contact, or via LinkedIn (${profile.contact.socials.linkedin}) and GitHub (${profile.contact.socials.github}).`,
    },
  ];
}
