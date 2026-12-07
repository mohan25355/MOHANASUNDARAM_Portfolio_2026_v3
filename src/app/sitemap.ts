import { MetadataRoute } from 'next';
import { serverDataService } from '@/lib/services/serverDataService';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const [projects, achievements, ipRecords] = await Promise.all([
    serverDataService.getProjects(true),
    serverDataService.getAchievements(true),
    serverDataService.getIPRecords(true),
  ]);

  const projectUrls = projects.map((p: any) => ({
    url: `${baseUrl}/projects/${p.slug}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  const achievementUrls = achievements.map((a: any) => ({
    url: `${baseUrl}/achievements/${a.slug}`,
    lastModified: a.updatedAt ? new Date(a.updatedAt) : new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }));

  const ipUrls = ipRecords.map((ip: any) => ({
    url: `${baseUrl}/intellectual-property/${ip.slug}`,
    lastModified: ip.updatedAt ? new Date(ip.updatedAt) : new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  const staticUrls = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/achievements`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
  ];

  return [...staticUrls, ...projectUrls, ...achievementUrls, ...ipUrls];
}
