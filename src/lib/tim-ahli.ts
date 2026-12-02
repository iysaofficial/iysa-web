import data from "@/content/generated/tim-ahli-dasbor.json";

/**
 * Tim ahli & staf ahli dari database dasbor (iysa_expert_members), diperkaya
 * direktori juri (judges) lewat nama tanpa gelar. HANYA kolom publik: nama,
 * institusi, negara, provinsi, pendidikan, bidang keahlian, foto, riwayat
 * menjuri & kepanitiaan. Surel, CV, ijazah, telepon, rekening TIDAK diambil.
 * Potret: scripts/tarik-tim-ahli.sql (baca-saja) → content/generated/tim-ahli-dasbor.json.
 */
export type Ahli = {
  nama: string;
  jenis: "tim_ahli" | "staff_ahli";
  institusi: string | null;
  negara: string | null;
  provinsi: string | null;
  pendidikan: string | null;
  keahlian: string[];
  foto: string | null;
  menjuri: { akronim: string; tahun: string }[];
  panitia: { akronim: string; tahun: string; jenis: string; jabatan: string | null }[];
};

export type Gelar = "profesor" | "doktor" | "magister" | "sarjana" | "lainnya";

/** Tingkat gelar tertinggi, diturunkan dari penulisan nama. */
export function gelarDari(nama: string): Gelar {
  if (/\bprof\b\.?/i.test(nama)) return "profesor";
  if (/\bdr\b\.?(?!\s*[a-z]{2,}\.)|\bph\.?d\b/i.test(nama) && !/\bdrs\b/i.test(nama)) return "doktor";
  if (/\bm\.\s?(pd|si|sc|t|kom|eng|ed|ak|m|h|kes|sn|ds|a|e|p|hum|ikom|i\.kom)\b|\bmt\b|\bmm\b|\bmba\b|\bm\.?sc\b/i.test(nama)) return "magister";
  if (/\bs\.\s?(pd|si|t|kom|e|ak|h|sos|ds|psi|ikom|i\.kom|st|tp|p|hum|farm|kep|gz)\b|\bst\b|\bse\b|\bb\.?sc\b/i.test(nama)) return "sarjana";
  return "lainnya";
}

/** Nama tanpa gelar (untuk monogram & urutan). */
export function namaPolos(nama: string): string {
  return nama
    .split(",")[0]
    .split(/\s+/)
    .filter((t) => !/\./.test(t) && !/^(prof|dr|ir|drs|hj?)$/i.test(t))
    .join(" ")
    .trim();
}

/** Daftar gelar yang tertulis di nama, untuk chip. */
export function daftarGelar(nama: string): string[] {
  const depan = (nama.match(/^((?:(?:prof|dr|ir|drs|hj?)\.?\s+)+)/i)?.[1] ?? "").trim().split(/\s+/).filter(Boolean);
  const belakang = nama.split(",").slice(1).map((x) => x.trim()).filter(Boolean);
  return [...depan, ...belakang].slice(0, 6);
}

export const semuaAhli = () => data as Ahli[];

/* ── Rumpun keahlian ───────────────────────────────────────────────────
 * Direktori juri mencatat keahlian sebagai label bebas (100+ variasi, banyak
 * kembar: "Life Science"/"Life Sciences", "Physic"/"Fisika"). Untuk publik,
 * label dirapikan (kembar dibuang) lalu dikelompokkan ke rumpun ilmu. */
export type Rumpun = "hayati" | "pangan" | "lingkungan" | "teknik" | "sains" | "sosial" | "ekonomi";

export const RUMPUN: Record<Rumpun, { id: string; en: string; ikon: string; warna: string; kata: RegExp }> = {
  hayati: { id: "Hayati & kesehatan", en: "Life & health", ikon: "M12 2c3 4 3 8 0 12s-3 8 0 8M7 6c3 2 7 2 10 0M7 18c3-2 7-2 10 0", warna: "#2e9c97", kata: /life|bio|health|kesehatan|medic|farma|pharm|biolog/i },
  pangan: { id: "Pangan & pertanian", en: "Food & agriculture", ikon: "M12 22V8M12 8c0-3 2-5 5-6 0 3-2 5-5 6zM12 12c0-3-2-5-5-6 0 3 2 5 5 6zM12 16c0-3 2-5 5-6 0 3-2 5-5 6z", warna: "#65a30d", kata: /food|pangan|agri|aqua|pertanian|plant|fisher/i },
  lingkungan: { id: "Lingkungan & bumi", en: "Environment & earth", ikon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c3 3 4 6.5 4 10s-1 7-4 10", warna: "#0e7490", kata: /environ|lingkungan|disaster|geograf|geo|sustain|climate|earth/i },
  teknik: { id: "Teknik & teknologi", en: "Engineering & tech", ikon: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z", warna: "#1f5fae", kata: /engineer|technolog|teknik|teknolog|iot|energy|energi|comput|informat|robot|artificial|\bai\b|software|electr/i },
  sains: { id: "Fisika, kimia & matematika", en: "Physics, chemistry & maths", ikon: "M9 3h6M10 3v6L4 20h16L14 9V3", warna: "#7c3aed", kata: /physic|fisika|chem|kimia|math|matematika|pure science|astro|statist/i },
  sosial: { id: "Sosial & pendidikan", en: "Social & education", ikon: "M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 3 9 3 12 0v-5", warna: "#ef5138", kata: /social|sosial|educat|pendidik|children|humanit|psych|culture|budaya|language|bahasa|innovative social/i },
  ekonomi: { id: "Ekonomi & bisnis", en: "Economics & business", ikon: "M3 3v18h18M7 15l4-4 3 3 5-6", warna: "#b45309", kata: /econom|ekonomi|business|bisnis|entrepreneur|manage|finance|keuangan|market/i },
};

/** Label keahlian yang sudah dirapikan (tanpa kembar, huruf awal kapital). */
export function rapikanKeahlian(daftar: string[]): string[] {
  const peta = new Map<string, string>();
  for (const k of daftar) {
    const bersih = k.trim().replace(/\s+/g, " ");
    const kunci = bersih.toLowerCase().replace(/sciences\b/g, "science").replace(/\bphysics?\b/g, "physic").replace(/[^a-z]/g, "");
    if (!peta.has(kunci)) peta.set(kunci, bersih);
  }
  return [...peta.values()].sort((a, b) => a.localeCompare(b));
}

/** Rumpun yang dicakup seorang ahli, terurut dari yang paling banyak labelnya. */
export function rumpunDari(keahlian: string[]): { rumpun: Rumpun; label: string[] }[] {
  const hasil = new Map<Rumpun, string[]>();
  for (const k of rapikanKeahlian(keahlian)) {
    for (const r of Object.keys(RUMPUN) as Rumpun[]) {
      if (RUMPUN[r].kata.test(k)) hasil.set(r, [...(hasil.get(r) ?? []), k]);
    }
  }
  return [...hasil.entries()].map(([rumpun, label]) => ({ rumpun, label })).sort((a, b) => b.label.length - a.label.length);
}
