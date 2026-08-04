import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard', '/settings', '/audit-logs', '/users', '/ask', '/inbox', '/themes', '/reports'],
    },
    sitemap: 'https://loop-ai.com/sitemap.xml',
  };
}
