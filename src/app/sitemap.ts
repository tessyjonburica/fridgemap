import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { PUBLIC_PAGES } from "@/lib/site";
import { siteUrl } from "@/lib/share";
import { createPublicClient } from "@/lib/supabase/public";

// Public pages plus every approved real spot (community fridges, food banks…).
// Food posts are left out: they last a few hours, so they'd be gone before a crawler came back.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const url = siteUrl();
  const pages: MetadataRoute.Sitemap = PUBLIC_PAGES.map((p) => ({
    url: `${url}${p.path === "/" ? "" : p.path}`,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
  return [...pages, ...(await spotEntries(url))];
}

async function spotEntries(url: string): Promise<MetadataRoute.Sitemap> {
  try {
    const { data, error } = await createPublicClient()
      .from("spots")
      .select("id, created_at")
      .eq("status", "approved")
      .eq("is_demo", false)
      .limit(5000);
    if (error) throw error;
    return (data ?? []).map((s) => ({
      url: `${url}/s/${s.id}`,
      lastModified: s.created_at,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
  } catch {
    // A database hiccup shouldn't take the whole sitemap down.
    return [];
  }
}
