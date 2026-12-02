import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { siteUrl } from "@/lib/seo";
import { allStaticPaths } from "@/lib/nav";
import { allEvents, allAffiliates } from "@/lib/data";
import { semuaTerbitan } from "@/lib/newsletter";
import { semuaSeriKurasi } from "@/lib/kurasi";
import { curation } from "@/content/external";

/**
 * Sitemap. Situs lama tidak punya satu pun — 80 halaman tanpa peta, sehingga
 * mesin pencari harus menemukannya dengan menjelajah tautan saja.
 *
 * Setiap URL terbit dalam dua bahasa, dengan alternates hreflang-nya, supaya
 * versi Indonesia dan Inggris terindeks sebagai halaman setara dan bukan
 * sebagai duplikat.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [{ terbitan }, seriKurasi] = await Promise.all([semuaTerbitan(), semuaSeriKurasi()]);

  const paths: { path: string; priority: number }[] = [
    ...allStaticPaths
      // /team/expert-staff hanya mengalihkan ke /team/ahli; halaman pengalihan tidak
      // pantas masuk sitemap.
      .filter((p) => p !== "/team/expert-staff")
      .map((p) => ({ path: p, priority: p === "/" ? 1 : 0.7 })),

    ...allEvents().map((e) => ({ path: `/events/${e.slug}`, priority: 0.8 })),
    ...terbitan.map((i) => ({ path: `/newsletter/${i.slug}`, priority: 0.5 })),
    ...allAffiliates().map((a) => ({ path: `/partners/${a.slug}`, priority: 0.6 })),
    ...curation.folders.map((f) => ({ path: `/curation/${f.key}`, priority: 0.4 })),
    ...seriKurasi.map((s) => ({ path: `/curation/${s.slug}`, priority: 0.5 })),
  ];

  return paths.flatMap(({ path, priority }) =>
    routing.locales.map((locale) => {
      const clean = path === "/" ? "" : path;
      return {
        url: `${siteUrl}/${locale}${clean}`,
        lastModified: now,
        changeFrequency: (path === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
        priority,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map((l) => [l, `${siteUrl}/${l}${clean}`]),
          ),
        },
      };
    }),
  );
}
