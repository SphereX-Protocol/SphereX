import type { MetadataRoute } from "next";
import { LEARN_TRACKS } from "@/lib/learnData";
import { SEED_BUILDERS, SEED_OPPORTUNITIES } from "@/lib/seedData";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://spherex.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/app`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];

  const learnRoutes: MetadataRoute.Sitemap = LEARN_TRACKS.map((t) => ({
    url: `${SITE_URL}/learn/${t.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const earnRoutes: MetadataRoute.Sitemap = SEED_OPPORTUNITIES.map((o) => ({
    url: `${SITE_URL}/earn/${o.id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const builderRoutes: MetadataRoute.Sitemap = SEED_BUILDERS.map((b) => ({
    url: `${SITE_URL}/u/${b.handle}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.65,
  }));

  return [...staticRoutes, ...learnRoutes, ...earnRoutes, ...builderRoutes];
}
