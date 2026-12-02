import { createClient } from "@supabase/supabase-js";

export const revalidate = 300;

function resolveBaseUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export default async function sitemap() {
  const baseUrl = resolveBaseUrl();
  const now = new Date();

  const staticEntries = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/peta`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/berita`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      return staticEntries;
    }

    const supabase = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data, error } = await supabase
      .from("berita")
      .select("id, slug, updated_at, published_at, created_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(200);

    if (error || !Array.isArray(data)) {
      return staticEntries;
    }

    const beritaEntries = data.map((b) => {
      const identifier = encodeURIComponent(String(b.slug || b.id));
      const rawDate = b.updated_at || b.published_at || b.created_at;
      const parsedDate = rawDate ? new Date(rawDate) : now;
      return {
        url: `${baseUrl}/berita/${identifier}`,
        lastModified: Number.isNaN(parsedDate.getTime()) ? now : parsedDate,
        changeFrequency: "weekly",
        priority: 0.7,
      };
    });

    return [...staticEntries, ...beritaEntries];
  } catch {
    return staticEntries;
  }
}
