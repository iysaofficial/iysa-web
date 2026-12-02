import data from "@/content/generated/tim-dasbor.json";

/**
 * Profil publik pengurus dari database dasbor (org_members + jabatan rangkap
 * + deskripsi jabatan & divisi). HANYA kolom yang layak publik: nama, jabatan,
 * divisi, lembaga, pendidikan terakhir, tahun bergabung.
 * Surel, telepon, alamat, tanggal lahir, rekening, NIK, catatan TIDAK diambil.
 *
 * Sumber: potret `content/generated/tim-dasbor.json` (scripts/tarik-tim.sql,
 * baca-saja). Dicocokkan ke data tim situs lewat nama tanpa gelar.
 */
export type ProfilDasbor = {
  nama: string;
  jabatan: string;
  divisi: string | null;
  tentangJabatan: string | null;
  tentangDivisi: string | null;
  lembaga: string | null;
  lembagaNama: string | null;
  lembagaLogo: string | null;
  pendidikan: string | null;
  sejak: number | null;
  rangkap: { jabatan: string; lembaga: string; logo: string | null }[];
  /** Nama rekan satu divisi (diisi saat dibaca). */
  rekan?: string[];
};

const kunci = (nama: string) =>
  nama.split(",")[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();

const PETA = new Map((data as ProfilDasbor[]).map((p) => [kunci(p.nama), p]));

function cari(nama: string): ProfilDasbor | null {
  const k = kunci(nama);
  if (PETA.has(k)) return PETA.get(k)!;
  // Cadangan: dua kata pertama sama (nama situs kadang lebih panjang/pendek).
  const dua = k.split(" ").slice(0, 2).join(" ");
  for (const [kk, p] of PETA) if (kk.split(" ").slice(0, 2).join(" ") === dua) return p;
  return null;
}

export function profilDasbor(nama: string): ProfilDasbor | null {
  const p = cari(nama);
  if (!p) return null;
  const rekan = p.divisi
    ? (data as ProfilDasbor[]).filter((x) => x.divisi === p.divisi && x.nama !== p.nama).map((x) => x.nama)
    : [];
  return { ...p, rekan };
}
