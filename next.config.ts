import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import legacyRedirects from "./src/content/generated/redirects.json";

/**
 * Path situs WAJIB bahasa Inggris (standar industri, 2026-12-01). Path lama
 * berbahasa Indonesia dialihkan permanen (308) supaya tautan yang sudah
 * tersebar & hasil mesin pencari tetap jalan. Yang lebih spesifik lebih dulu.
 */
const RUTE_LAMA: [string, string][] = [
  ["event/seri", "events/series"],
  ["event/afiliasi", "events/affiliates"],
  ["event/situs", "events/sites"],
  ["event", "events"],
  ["galeri/foto", "gallery/photos"],
  ["galeri/video", "gallery/videos"],
  ["galeri", "gallery"],
  ["kalender", "calendar"],
  ["kontak", "contact"],
  ["kurasi", "curation"],
  ["mitra", "partners"],
  ["profil", "about"],
  ["tim/staf-ahli", "team/expert-staff"],
  ["tim/ahli", "team/experts"],
  ["tim", "team"],
];
const ruteLamaKeInggris = () =>
  RUTE_LAMA.flatMap(([lama, baru]) => [
    { source: `/:locale(id|en)/${lama}`, destination: `/:locale/${baru}`, permanent: true },
    { source: `/:locale(id|en)/${lama}/:path*`, destination: `/:locale/${baru}/:path*`, permanent: true },
  ]);

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  reactStrictMode: true,

  // Build Vercel (AS) kadang lambat menjangkau API dasbor di VPS Indonesia;
  // beranda memanggil banyak API dengan retry. 60 dtk bawaan membuat deploy
  // gagal (2026-12-02), jadi beri ruang sampai 180 dtk.
  staticPageGenerationTimeout: 180,

  // Aset di situs lama disajikan dari repo. Yang baru mengandalkan pengoptimal
  // gambar Next: satu berkas sumber, banyak ukuran, format modern otomatis.
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "drive.google.com" },
      { protocol: "https", hostname: "api-dashboard.iysa.or.id" },
    ],
  },

  async redirects() {
    // 280 redirect dibangun scripts/build-redirects.mjs dari App.js lama.
    // Skrip itu gagal kalau ada satu rute lama tanpa tujuan, jadi daftar ini
    // tidak pernah separuh jadi.
    // Tidak berlaku di subdomain situs afiliasi (<seri>.iysa.or.id, lihat
    // src/middleware.ts): di sana "/" adalah halaman event, bukan /id.
    const bukanSitusAfiliasi = [{ type: "host" as const, value: "(?!www\\.)[a-z0-9-]+\\.iysa\\.or\\.id" }];
    return [...legacyRedirects, ...ruteLamaKeInggris()].map((r) => ({ ...r, missing: bukanSitusAfiliasi }));
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      /* Aset statis /media (foto, logo, tekstur): disimpan peramban 7 hari,
         lalu diperbarui di latar (stale-while-revalidate) — kunjungan ulang
         tidak mengunduh ulang. Nama berkas tidak ber-hash, jadi bukan 1 tahun. */
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
};

export default withNextIntl(config);
