/**
 * Teks antarmuka newsletter (daftar + ruang baca) dalam dua bahasa.
 *
 * Disimpan di sini, bukan di messages/*.json, karena sebagian besar dipakai
 * komponen klien kecil (bilah alat pembaca, jejak baca) yang lebih ringan
 * menerima satu objek daripada memasang penyedia terjemahan sendiri.
 */
export const TEKS_NEWSLETTER = {
  id: {
    sejak: (th: number) => `Newsletter IYSA · sejak ${th}`,
    leadHero: "Rekap event, pengumuman, dan cerita peserta IYSA — dibaca langsung di halaman, tanpa aplikasi tambahan.",
    terbitan: "terbitan",
    halaman: "halaman",
    tahun: "tahun",
    terbaru: "Terbitan terbaru",
    bacaSekarang: "Baca sekarang",
    unduh: "Unduh PDF",
    menit: (n: number) => `± ${n} menit baca`,
    hal: (n: number) => `${n} hal.`,
    halPanjang: (n: number) => `${n} halaman`,
    lanjutkan: "Lanjutkan membaca",
    sudahDibaca: "Sudah dibaca",
    arsip: "Rak Arsip",
    arsipLead: "Semua terbitan disusun per tahun. Geser rak untuk melihat sampulnya, pilih satu untuk membacanya.",
    tahunMeta: (n: number, h: number) => `${n} terbitan${h ? ` · ${h.toLocaleString("id-ID")} halaman` : ""}`,
    bulanSingkat: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
    geserKiri: "Geser rak ke kiri",
    geserKanan: "Geser rak ke kanan",
    langgananJudul: "Terbitan Berikutnya Langsung ke Surelmu",
    langgananLead: "Satu surel setiap kali terbitan baru keluar — tidak lebih.",
    langgananPoin: ["Rekap event & pemenang", "Pengumuman pendaftaran", "Berhenti kapan saja"],
    // ── ruang baca ──
    mulaiBaca: "Mulai membaca",
    ke: (n: number, total: number) => `Terbitan ke-${n} dari ${total}`,
    bahasa: "Bahasa",
    bagikan: "Bagikan",
    disalin: "Tautan disalin",
    layarPenuh: "Layar penuh",
    keluarPenuh: "Keluar layar penuh",
    perbesar: "Perbesar",
    perkecil: "Perkecil",
    bukaTab: "Buka di tab baru",
    memuat: "Memuat terbitan…",
    lambat: "Lambat? Buka PDF di tab baru",
    bacaDiSini: "Baca di halaman ini",
    berkasBesar: (u: string) => `Berkas ${u}. Di data seluler, sebaiknya unduh lewat Wi-Fi.`,
    berkasLead: "Terbitan ini dibuka langsung dari arsip PDF dasbor IYSA.",
    ponselLead: "Di ponsel, PDF terbuka paling nyaman di penampil bawaan perangkat.",
    bukaPdf: "Buka PDF",
    pintasan: "Pintasan",
    pintasanIsi: [["← →", "balik halaman"], ["Shift ← →", "terbitan lain"], ["F", "layar penuh"], ["Esc", "keluar"]] as [string, string][],
    halKe: (a: string, n: number) => `Hal. ${a} / ${n}`,
    halamanBuku: "Halaman",
    mundur: "Halaman sebelumnya",
    maju: "Halaman berikutnya",
    lanjutDari: (n: number) => `Melanjutkan dari hal. ${n}`,
    dariAwal: "Mulai dari awal",
    membukaBuku: "Menyiapkan buku…",
    gagalBuku: "Mode buku tidak bisa dimuat — memakai penampil biasa.",
    sebelumnya: "Lebih lama",
    berikutnya: "Lebih baru",
    lainTahun: (th: number) => `Terbitan Lain ${th}`,
    sedangDibaca: "Sedang dibaca",
    selesai: "Selesai Membaca?",
    selesaiLead: "Lanjut ke terbitan di sebelahnya, atau kembali ke rak arsip.",
    semua: "Semua terbitan",
    kosong: "PDF belum tersedia",
    kosongLead: "Terbitan ini tercatat di arsip, tapi berkas PDF-nya belum diunggah. Coba terbitan lain dulu.",
    alatBaca: "Alat baca",
  },
  en: {
    sejak: (th: number) => `IYSA Newsletter · since ${th}`,
    leadHero: "IYSA event recaps, announcements, and participant stories — read right on the page, no extra app needed.",
    terbitan: "issues",
    halaman: "pages",
    tahun: "years",
    terbaru: "Latest issue",
    bacaSekarang: "Read now",
    unduh: "Download PDF",
    menit: (n: number) => `~${n} min read`,
    hal: (n: number) => `${n} pp.`,
    halPanjang: (n: number) => `${n} pages`,
    lanjutkan: "Continue reading",
    sudahDibaca: "Read",
    arsip: "Archive Shelf",
    arsipLead: "Every issue, shelved by year. Slide a shelf to browse the covers, pick one to read it.",
    tahunMeta: (n: number, h: number) => `${n} issue${n === 1 ? "" : "s"}${h ? ` · ${h.toLocaleString("en-GB")} pages` : ""}`,
    bulanSingkat: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    geserKiri: "Slide shelf left",
    geserKanan: "Slide shelf right",
    langgananJudul: "Get the Next Issue in Your Inbox",
    langgananLead: "One email whenever a new issue comes out — nothing more.",
    langgananPoin: ["Event recaps & winners", "Registration announcements", "Unsubscribe any time"],
    mulaiBaca: "Start reading",
    ke: (n: number, total: number) => `Issue ${n} of ${total}`,
    bahasa: "Language",
    bagikan: "Share",
    disalin: "Link copied",
    layarPenuh: "Full screen",
    keluarPenuh: "Exit full screen",
    perbesar: "Zoom in",
    perkecil: "Zoom out",
    bukaTab: "Open in new tab",
    memuat: "Loading issue…",
    lambat: "Slow? Open the PDF in a new tab",
    bacaDiSini: "Read on this page",
    berkasBesar: (u: string) => `File size ${u}. On mobile data, download over Wi-Fi if you can.`,
    berkasLead: "This issue opens straight from the IYSA dashboard PDF archive.",
    ponselLead: "On phones, the PDF reads best in your device's own viewer.",
    bukaPdf: "Open PDF",
    pintasan: "Shortcuts",
    pintasanIsi: [["← →", "turn page"], ["Shift ← →", "other issues"], ["F", "full screen"], ["Esc", "exit"]] as [string, string][],
    halKe: (a: string, n: number) => `p. ${a} / ${n}`,
    halamanBuku: "Page",
    mundur: "Previous page",
    maju: "Next page",
    lanjutDari: (n: number) => `Resuming from page ${n}`,
    dariAwal: "Start over",
    membukaBuku: "Preparing the book…",
    gagalBuku: "Book mode could not load — using the plain viewer.",
    sebelumnya: "Older",
    berikutnya: "Newer",
    lainTahun: (th: number) => `More from ${th}`,
    sedangDibaca: "Now reading",
    selesai: "Finished Reading?",
    selesaiLead: "Move on to the neighbouring issue, or head back to the archive shelf.",
    semua: "All issues",
    kosong: "PDF not available yet",
    kosongLead: "This issue is in the archive, but its PDF has not been uploaded yet. Try another issue for now.",
    alatBaca: "Reading tools",
  },
};

export type TeksNewsletter = (typeof TEKS_NEWSLETTER)["id"];

/** Kunci localStorage jejak baca (pembaca → daftar). */
export const KUNCI_JEJAK = "iysa-newsletter-jejak";
export type JejakBaca = {
  terakhir?: { slug: string; label: string; waktu: number; halaman?: number };
  dibaca: string[];
  /** Halaman terakhir (indeks 0) per terbitan — flipbook melanjutkan dari sini. */
  posisi?: Record<string, number>;
};

export function bacaJejak(): JejakBaca {
  try {
    const j = JSON.parse(localStorage.getItem(KUNCI_JEJAK) ?? "null") as JejakBaca | null;
    return j && Array.isArray(j.dibaca) ? j : { dibaca: [] };
  } catch {
    return { dibaca: [] };
  }
}

export function catatJejak(slug: string, label: string) {
  try {
    const j = bacaJejak();
    const dibaca = [slug, ...j.dibaca.filter((s) => s !== slug)].slice(0, 120);
    const terakhir = { slug, label, waktu: Date.now(), halaman: j.posisi?.[slug] };
    localStorage.setItem(KUNCI_JEJAK, JSON.stringify({ ...j, terakhir, dibaca }));
  } catch {
    /* Mode privat / penyimpanan penuh: jejak baca hanya fitur tambahan. */
  }
}

/** Simpan halaman yang sedang dibuka (indeks 0) untuk "lanjutkan membaca". */
export function catatPosisi(slug: string, halaman: number) {
  try {
    const j = bacaJejak();
    const posisi = { ...(j.posisi ?? {}), [slug]: halaman };
    const terakhir = j.terakhir?.slug === slug ? { ...j.terakhir, halaman } : j.terakhir;
    localStorage.setItem(KUNCI_JEJAK, JSON.stringify({ ...j, posisi, terakhir }));
  } catch {
    /* abaikan */
  }
}

export function posisiTersimpan(slug: string): number {
  try {
    return bacaJejak().posisi?.[slug] ?? 0;
  } catch {
    return 0;
  }
}
