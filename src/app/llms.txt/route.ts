import { NextResponse } from 'next/server';
import { serverDataService } from '@/lib/services/serverDataService';

export async function GET() {
  const profile = await serverDataService.getProfile();
  const projects = await serverDataService.getProjects(true);
  const achievements = await serverDataService.getAchievements(true);
  const contact = profile.contact;

  const content = `# MOHANASUNDARAM B — DIGITAL IDENTITY SUMMARY

Name: Mohanasundaram B
Short Name / Monogram: MB
Primary Role: Computer Science Engineer, Full-Stack Developer, AI & IoT Explorer
Location: Tamil Nadu, India
Education: B.E. Computer Science and Engineering, Mailam Engineering College (Graduation Year: 2028, Academic CGPA: 8.7)
Internship: Web Development Intern at OneYes InfoTech Solutions
Primary Email: ${contact.email}
Phone: ${contact.phoneDisplay}
WhatsApp: ${contact.whatsapp}
LinkedIn: ${contact.socials.linkedin}
GitHub: ${contact.socials.github}
Instagram: ${contact.socials.instagram}

## Core Technical Expertise
- Frontend: HTML5, CSS3, JavaScript, TypeScript, React.js, Next.js, Tailwind CSS
- Backend & Database: Node.js, Express, MongoDB, Firebase, Supabase, PostgreSQL
- Programming Languages: Python, C, C++, Java
- Artificial Intelligence & Machine Learning: Machine Learning models, Computer Vision algorithms, TensorFlow, PyTorch
- Tools & Hardware: Git, GitHub, ESP32 IoT Micro-controllers, Embedded C++

## Key Projects
${projects
      .map(
        (p) => `- ${p.title} (${p.category}): ${p.shortDescription} [Status: ${p.status}]`
      )
      .join('\n')}

## Intellectual Property Patent
- Ecovision: Leaf-Based Plant Identification and Knowledge Platform (Patent Application Publication No: 202541061145 A, Published 11 July 2025, Indian Patent Office).

## Key Hackathons & Awards
${achievements
      .map(
        (a) => `- ${a.title}: ${a.eventMemory.slice(0, 140)}... (Result: ${a.result}, Organizer: ${a.organizer})`
      )
      .join('\n')}

## Contact & Resume
- Portfolio Website: https://mohanasundaram.dev
- Resume Download: ${profile.resumeUrl}
- Contact Form: https://mohanasundaram.dev/contact
`;

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
