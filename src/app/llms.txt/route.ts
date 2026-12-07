import { NextResponse } from 'next/server';
import { serverDataService } from '@/lib/services/serverDataService';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mohanasundaram.site';
  const [profile, projects, achievements, skills, allIpRecords] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getProjects(true),
    serverDataService.getAchievements(true),
    serverDataService.getSkillCategories(),
    serverDataService.getIPRecords(),
  ]);
  const ipRecords = allIpRecords.filter((ip) => ip.published !== false);
  const contact = profile.contact;

  const content = `# ${profile.name.toUpperCase()} — DIGITAL IDENTITY SUMMARY

Name: ${profile.name}
Short Name / Monogram: ${profile.shortName}
Primary Role: ${profile.currentRole}
Location: ${profile.location}
Education: ${profile.degree}, ${profile.college} (Graduation Year: ${profile.graduationYear}, Academic CGPA: ${profile.cgpa})
Internship: Web Development Intern at OneYes InfoTech Solutions
Primary Email: ${contact.email}
Phone: ${contact.phoneDisplay}
WhatsApp: ${contact.whatsapp}
LinkedIn: ${contact.socials.linkedin}
GitHub: ${contact.socials.github}
Instagram: ${contact.socials.instagram}

## Core Technical Expertise
${skills.map((cat) => `- ${cat.categoryName}: ${cat.skills.join(', ')}`).join('\n')}

## Key Projects
${projects
      .map(
        (p) => `- ${p.title} (${p.category}): ${p.shortDescription} [Status: ${p.status}]`
      )
      .join('\n')}

## Intellectual Property & Patents
${ipRecords
      .map(
        (ip) => `- ${ip.title} (${ip.type}${ip.applicationNumber ? `, Application No: ${ip.applicationNumber}` : ''}${ip.designNumber ? `, Design No: ${ip.designNumber}` : ''}, ${ip.country})`
      )
      .join('\n')}

## Key Hackathons & Awards
${achievements
      .map(
        (a) => `- ${a.title}: ${a.eventMemory.slice(0, 140)}... (Result: ${a.result}, Organizer: ${a.organizer})`
      )
      .join('\n')}

## Contact & Resume
- Portfolio Website: ${siteUrl}
- Resume Download: ${profile.resumeUrl}
- Contact Form: ${siteUrl}/contact
`;

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
