import { NextResponse } from 'next/server';
import { serverDataService } from '@/lib/services/serverDataService';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = getSiteUrl();
  const [profile, projects, achievements, skills, ipRecords] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getProjects(true),
    serverDataService.getAchievements(true),
    serverDataService.getSkillCategories(),
    serverDataService.getIPRecords(true),
  ]);
  const contact = profile.contact;

  const content = `# ${profile.name} — FACTUAL PORTFOLIO & IDENTITY SUMMARY

> Supplementary machine-readable overview for ${siteUrl}

## Person & Primary Identity
- Name: ${profile.name}
- Role: Software Engineer, AI Developer, Full-Stack Developer, Technology Builder
- Education: ${profile.degree}, ${profile.college} (Expected Graduation: ${profile.graduationYear}, CGPA: ${profile.cgpa})
- Internship Experience: Web Development Intern at ${profile.internship}
- Location: ${profile.location}
- Canonical Portfolio URL: ${siteUrl}
- Email: ${contact.email}
- Phone: ${contact.phoneDisplay}
- LinkedIn: ${contact.socials.linkedin}
- GitHub: ${contact.socials.github}
- Instagram: ${contact.socials.instagram}

## Technical Skills Matrix
${skills
  .map((cat) => {
    const working = (cat.workingSkills || cat.skills || []).join(', ');
    const learning =
      cat.learningSkills && cat.learningSkills.length > 0
        ? ` | Currently Learning: ${cat.learningSkills.join(', ')}`
        : '';
    return `- ${cat.categoryName} (Working Proficiency): ${working}${learning}`;
  })
  .join('\n')}

## Published Projects
${projects
  .map(
    (p) =>
      `- ${p.title} (${p.category}, ${p.status}): ${p.shortDescription} | Stack: ${p.technologies.join(', ')} | URL: ${siteUrl}/projects/${p.slug}`
  )
  .join('\n')}

## Intellectual Property (Factual Legal Status)
${ipRecords
  .map((ip) => {
    if (ip.type === 'Patent Application') {
      return `- ${ip.title} [Published Patent Application — not yet a granted patent]: Application No. ${ip.applicationNumber || 'N/A'}, Filed: ${ip.filingDate || 'N/A'}, Published: ${ip.publicationDate || 'N/A'}, Publication: ${ip.journalNumber || 'N/A'}, First Inventor: Mohanasundaram B | URL: ${siteUrl}/intellectual-property/${ip.slug}`;
    }
    return `- ${ip.title} [Registered Design — not a patent]: Design Registration No. ${ip.designNumber || 'N/A'}, Registered: ${ip.registrationDate || 'N/A'}, Certificate Issued: ${ip.certificateIssueDate || 'N/A'}, Class: ${ip.classNumber || 'N/A'}, Owner/Applicant: ${ip.applicant || 'Mohanasundaram B'} | URL: ${siteUrl}/intellectual-property/${ip.slug}`;
  })
  .join('\n')}

## Hackathon & Competition Recognitions
${achievements
  .map(
    (a) =>
      `- ${a.title} | Organizer: ${a.organizer} | Placement: ${a.result} (${a.date}) | URL: ${siteUrl}/achievements/${a.slug}`
  )
  .join('\n')}

## Quick Facts & Opportunities
- Open To: Software Engineering Internships, Full-Stack Web Development (React, Next.js, TypeScript, Node.js), Applied AI & Computer Vision Collaborations
- Location: ${profile.location} (Tamil Nadu, India — Open for Remote Work)

## Pages
- Home: ${siteUrl}
- About & Q&A: ${siteUrl}/about
- Projects Archive: ${siteUrl}/projects
- Achievements & IP: ${siteUrl}/achievements
- Contact: ${siteUrl}/contact
`;

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
    },
  });
}
