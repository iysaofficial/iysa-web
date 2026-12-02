import { type MitraMaster } from "@/lib/mitra-dashboard";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";

/** Unsur mitra di master dasbor, dua bahasa — label filter & kata cari. */
export const UNSUR_MITRA: Record<string, { id: string; en: string }> = {
  akademisi: { id: "Akademisi", en: "Academia" },
  praktisi: { id: "Praktisi", en: "Practitioners" },
  dudi_iduka: { id: "Dunia usaha & industri", en: "Business & industry" },
};
const CAKUPAN: Record<string, string[]> = {
  nasional: ["nasional", "national", "indonesia"],
  internasional: ["internasional", "international", "luar negeri", "abroad"],
};

/**
 * Atribut standar daftar data (components/penyaring-daftar) untuk satu mitra
 * master. Kunci filter: `jenis=institusi`, `cakupan`, `unsur`.
 */
export function atributMitraMaster(m: MitraMaster) {
  return {
    "data-item": "",
    "data-cari": indeksCari(
      m.nama, m.singkatan, m.lokasi, m.situs?.replace(/^https?:\/\//, ""),
      UNSUR_MITRA[m.unsur] ? [UNSUR_MITRA[m.unsur].id, UNSUR_MITRA[m.unsur].en] : m.unsur,
      CAKUPAN[m.cakupan] ?? m.cakupan,
      "institusi", "institution", "mitra", "partner",
    ),
    "data-f-type": "institusi",
    "data-f-scope": nilaiSaring(m.cakupan),
    "data-f-sector": nilaiSaring(m.unsur),
  };
}

/**
 * Dinding logo institusi mitra dari master data dasbor. Pola visualnya sama
 * dengan `PartnerWall` (kotak seragam, logo diredam abu-abu sampai disentuh),
 * tapi kini namanya ada sebagai data, jadi tiap logo diberi `alt` dan
 * keterangan nama di bawahnya.
 *
 * Logo dilayani `/logo/master-mitra/:id?v=` dasbor (disinggahkan setahun),
 * bukan lewat next/image — alamatnya di luar pola gambar remote situs.
 *
 * `saring` memasang atribut penyaring (halaman /partners); beranda tidak butuh
 * dan tidak perlu menanggung indeks cari di HTML-nya.
 */
export function MitraMasterWall({ mitra, saring = false }: { mitra: MitraMaster[]; saring?: boolean }) {
  const items = mitra.filter((m): m is MitraMaster & { logo: string } => Boolean(m.logo));
  return (
    <ul className="muncul-anak grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((m) => (
        <li key={m.id} className="kartu" {...(saring ? atributMitraMaster(m) : {})}>
          <div className="sel-logo flex h-28 items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.logo}
              alt={m.nama}
              width={160}
              height={96}
              loading="lazy"
              decoding="async"
              className="logo-mitra h-full w-full object-contain"
            />
          </div>
          <p className="border-t border-[var(--line)] px-3 py-2.5 text-center text-[12.5px] leading-snug text-[var(--ink-muted)]">
            {m.singkatan && m.singkatan.length <= 12 && m.singkatan !== m.nama ? `${m.nama} (${m.singkatan})` : m.nama}
          </p>
        </li>
      ))}
    </ul>
  );
}
