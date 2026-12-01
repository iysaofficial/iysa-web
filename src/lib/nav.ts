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
    path: "/event",
    children: [
      { key: "allEvents", path: "/event" },
      { key: "calendar", path: "/kalender" },
      { key: "affiliateEvents", path: "/event/afiliasi" },
      { key: "eventSites", path: "/event/situs" },
    ],
  },
  { key: "curation", path: "/kurasi" },
  {
    key: "news",
    path: "/newsletter",
    children: [
      { key: "newsletter", path: "/newsletter" },
      { key: "photos", path: "/galeri/foto" },
      { key: "videos", path: "/galeri/video" },
    ],
  },
  {
    key: "about",
    path: "/profil",
    children: [
      { key: "profile", path: "/profil" },
      { key: "team", path: "/tim" },
      { key: "expertTeam", path: "/tim/ahli" },
      { key: "partners", path: "/mitra" },
      { key: "faq", path: "/faq" },
      { key: "contact", path: "/kontak" },
    ],
  },
];

/** Daftar datar untuk kolom "Jelajahi" di kaki halaman. */
export const footerNav: NavItem[] = [
  { key: "profile", path: "/profil" },
  { key: "events", path: "/event" },
  { key: "team", path: "/tim" },
  { key: "calendarShort", path: "/kalender" },
  { key: "newsletter", path: "/newsletter" },
  { key: "gallery", path: "/galeri/foto" },
  { key: "faq", path: "/faq" },
  { key: "contact", path: "/kontak" },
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
  { key: "curation", path: "/kurasi" },
  { key: "calendar", path: "/kalender" },
  { key: "partners", path: "/mitra" },
  { key: "affiliateEvents", path: "/event/afiliasi" },
  { key: "eventSites", path: "/event/situs" },
  { key: "photos", path: "/galeri/foto" },
  { key: "expertTeam", path: "/tim/ahli" },
];

export const secondaryPaths = [
  ...secondaryNav.map((n) => n.path),
  "/tim/staf-ahli",
];

export const allStaticPaths = [
  "/",
  ...primaryNav.map((n) => n.path),
  ...primaryNav.flatMap((n) => n.children?.map((c) => c.path) ?? []),
  ...secondaryPaths,
].filter((p, i, a) => a.indexOf(p) === i);
