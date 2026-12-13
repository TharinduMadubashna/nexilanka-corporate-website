import type { MetadataRoute } from "next";
import {
  getPublicArticles,
  getPublicPortfolioProjects,
  getPublicServices,
} from "@/lib/cms/public";

export const dynamic = "force-dynamic";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nexilanka.lk").replace(/\/$/, "");

/**
 * Static public routes that are always present.
 * `/pricing`, `/privacy` and `/terms` are part of the approved V1 route list.
 */
const STATIC_ROUTES: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/services", priority: 0.9, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "weekly" },
  { path: "/portfolio", priority: 0.8, changeFrequency: "monthly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.8, changeFrequency: "monthly" },
  { path: "/insights", priority: 0.7, changeFrequency: "weekly" },
  { path: "/products", priority: 0.6, changeFrequency: "monthly" },
  { path: "/careers", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Dynamic entries are read from the live CMS. A failure here must not take
  // the sitemap down, so each collection is guarded independently.
  let serviceEntries: MetadataRoute.Sitemap = [];
  try {
    serviceEntries = getPublicServices().map((service) => ({
      url: `${SITE_URL}/services/${service.serviceCode}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));
  } catch {
    serviceEntries = [];
  }

  let projectEntries: MetadataRoute.Sitemap = [];
  try {
    projectEntries = getPublicPortfolioProjects().map((project) => ({
      url: `${SITE_URL}/portfolio/${project.projectCode}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  } catch {
    projectEntries = [];
  }

  let articleEntries: MetadataRoute.Sitemap = [];
  try {
    articleEntries = getPublicArticles().map((article) => ({
      url: `${SITE_URL}/insights/${article.slug}`,
      lastModified: article.publishedAt ? new Date(article.publishedAt) : lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
  } catch {
    articleEntries = [];
  }

  return [...staticEntries, ...serviceEntries, ...projectEntries, ...articleEntries];
}
