import type { CSSProperties } from "react";
import { type MitraMaster, situsMitra } from "@/lib/mitra-dashboard";

/**
 * Dinding mitra beranda (2026-12-01, "kasih terobosan"): dua pita logo yang
 * berjalan berlawanan arah tanpa henti, tepi kiri-kanan memudar. Disentuh →
 * pita berhenti dan logo yang disentuh kembali berwarna. Logo tanpa gambar
 * tidak masuk pita (lihat beranda: satu baris ringkas "+N mitra lainnya").
 *
 * Isi pita digandakan sekali supaya putarannya mulus (translate −50%);
 * salinannya `aria-hidden` dan tidak bisa difokus. Gerak dikurangi → pita
 * diam dan bisa digeser manual.
 */
function Ubin({ m, salinan }: { m: MitraMaster & { logo: string }; salinan?: boolean }) {
  const href = situsMitra(m);
  const isi = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.logo} alt={salinan ? "" : m.nama} width={160} height={80} loading="lazy" decoding="async" className="logo-mitra h-14 w-auto max-w-[150px] object-contain" />
      <span className="ubin-mitra-nama">{m.singkatan || m.nama}</span>
    </>
  );
  const kelas = "ubin-mitra sel-logo";
  return (
    <li aria-hidden={salinan || undefined} title={m.nama}>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" tabIndex={salinan ? -1 : undefined} className={kelas}>
          {isi}
        </a>
      ) : (
        <div className={kelas}>{isi}</div>
      )}
    </li>
  );
}

/** Separuh pita minimal sebanyak ini ubin (± 3.600 px) supaya selalu lebih
 *  lebar dari layar terlebar — kalau mitranya sedikit, pita dulu bolong
 *  (2026-12-02). Kurang → set diulang. */
const MIN_UBIN = 10;

function Pita({ mitra, balik }: { mitra: (MitraMaster & { logo: string })[]; balik?: boolean }) {
  const ulang = Math.max(1, Math.ceil(MIN_UBIN / mitra.length));
  const separuh = Array.from({ length: ulang }, (_, u) => mitra.map((m) => ({ m, u }))).flat();
  const durasi = Math.max(30, separuh.length * 5);
  return (
    <div className="pita-mitra" style={{ "--durasi-pita": `${durasi}s` } as CSSProperties}>
      <ul className={`pita-mitra-jalur ${balik ? "balik" : ""}`}>
        {separuh.map(({ m, u }) => <Ubin key={`${u}-${m.id}`} m={m} salinan={u > 0} />)}
        {separuh.map(({ m, u }) => <Ubin key={`s-${u}-${m.id}`} m={m} salinan />)}
      </ul>
    </div>
  );
}

export function MitraMarquee({ mitra }: { mitra: MitraMaster[] }) {
  const berlogo = mitra.filter((m): m is MitraMaster & { logo: string } => Boolean(m.logo));
  if (berlogo.length === 0) return null;
  const tengah = Math.ceil(berlogo.length / 2);
  const atas = berlogo.slice(0, tengah);
  const bawah = berlogo.slice(tengah);
  return (
    <div className="flex flex-col gap-3">
      <Pita mitra={atas} />
      {bawah.length > 0 && <Pita mitra={bawah} balik />}
    </div>
  );
}
