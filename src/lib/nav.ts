/**
 * Satu sumber untuk navigasi — dipakai header, footer, dan sitemap.
 *
 * `key` merujuk ke messages/*.json namespace "nav".
 * `path` ditulis tanpa prefiks locale; komponen Link dari next-intl yang
 * menambahkannya.
 */

export type NavItem = {
  key: string;
  path: string;
  children?: NavItem[];
};

/**
 * Menu atas berkelompok (2026-12-01, permintaan Pras). Dulu delapan menu
 * sejajar, Kurasi tidak ada di atas, dan Galeri langsung membuka video.
 * Kelompok hanya memuat halaman yang SUDAH ada; jalur per peran ("Ikut
 * Serta") dan daftar pemenang menyusul di tahap berikutnya.
 * `path` kelompok = tujuan bila judul menunya diklik.
 */
export const primaryNav: NavItem[] = [
  {
    key: "competitions",
    path: "/events",
    children: [
      { key: "allEvents", path: "/events" },
      { key: "calendar", path: "/calendar" },
      { key: "affiliateEvents", path: "/events/affiliates" },
      { key: "eventSites", path: "/events/sites" },
    ],
  },
  { key: "curation", path: "/curation" },
  {
    key: "news",
    path: "/newsletter",
    children: [
      { key: "newsletter", path: "/newsletter" },
      { key: "photos", path: "/gallery/photos" },
      { key: "videos", path: "/gallery/videos" },
    ],
  },
  {
    key: "about",
    path: "/about",
    children: [
      { key: "profile", path: "/about" },
      { key: "team", path: "/team" },
      { key: "expertTeam", path: "/team/experts" },
      { key: "partners", path: "/partners" },
      { key: "faq", path: "/faq" },
      { key: "contact", path: "/contact" },
    ],
  },
];

/** Daftar datar untuk kolom "Jelajahi" di kaki halaman. */
export const footerNav: NavItem[] = [
  { key: "profile", path: "/about" },
  { key: "events", path: "/events" },
  { key: "team", path: "/team" },
  { key: "calendarShort", path: "/calendar" },
  { key: "newsletter", path: "/newsletter" },
  { key: "gallery", path: "/gallery/photos" },
  { key: "faq", path: "/faq" },
  { key: "contact", path: "/contact" },
];

/**
 * Halaman di luar menu utama.
 *
 * ── Kenapa daftar ini sekarang juga dirender ─────────────────────────────
 *
 * Semula ia hanya memberi makan sitemap, dan akibatnya ada empat halaman yang
 * TIDAK BISA DIJANGKAU dari mana pun di situs: kalender event, galeri foto,
 * kurasi, dan event afiliasi. Keempatnya punya padanan di menu situs lama —
 * di sana mereka duduk di dropdown "Our Events", "Gallery", dan "Event Info".
 * Penulisan ulang meratakan menunya jadi satu tingkat tanpa memindahkan isi
 * dropdown-nya ke mana pun.
 *
 * Mesin pencari menemukannya lewat sitemap, tapi pengunjung tidak punya satu
 * pun jalan ke sana. Sekarang daftar ini jadi indeks di kaki halaman, jadi
 * tiap halaman punya sedikitnya satu tautan masuk.
 */
export const secondaryNav: NavItem[] = [
  { key: "curation", path: "/curation" },
  { key: "calendar", path: "/calendar" },
  { key: "partners", path: "/partners" },
  { key: "affiliateEvents", path: "/events/affiliates" },
  { key: "eventSites", path: "/events/sites" },
  { key: "photos", path: "/gallery/photos" },
  { key: "expertTeam", path: "/team/experts" },
];

export const secondaryPaths = [
  ...secondaryNav.map((n) => n.path),
  "/team/expert-staff",
];

export const allStaticPaths = [
  "/",
  ...primaryNav.map((n) => n.path),
  ...primaryNav.flatMap((n) => n.children?.map((c) => c.path) ?? []),
  ...secondaryPaths,
].filter((p, i, a) => a.indexOf(p) === i);
