import { Link } from "@/i18n/navigation";
import type { Penghargaan } from "@/lib/edisi-detail";
import type { RakTahun } from "@/lib/seri-olah";

/**
 * "Rak medali" — pemenang tiap tahun (2026-12-01).
 *
 * Tiap tahun satu RAK: papan tahun di kiri, medali berpita di atas bilah rak.
 * Satu medali = satu daftar pemenang (PDF/Drive) untuk satu jenjang; warnanya
 * menandai jalurnya (luring teal, daring navy, penghargaan khusus berbintang).
 * Isi medalinya singkatan jenjang (SD, SMP, SMA, PT), jadi satu rak terbaca
 * sekilas: "2025 — luring 4 jenjang, daring 4 jenjang, plus khusus".
 *
 * Di atas rak: TANGGA MEDALI — ambang nilai Gold/Silver/Bronze edisi berjalan
 * digambar sebagai satu batang 0–100, bukan tabel angka.
 */
export function SeriRakMedali({
  rak,
  ambang,
  slug,
  locale,
}: {
  rak: RakTahun[];
  ambang: Penghargaan[];
  slug: string;
  locale: string;
}) {
  const en = locale === "en";
  const JENIS = {
    luring: en ? "Onsite" : "Luring",
    daring: en ? "Online" : "Daring",
    khusus: en ? "Special" : "Khusus",
  };
  /* Tangga hanya untuk penghargaan bernilai (Gold/Silver/Bronze). */
  const tangga = ambang
    .filter((a) => a.nilaiMin != null && a.nilaiMaks != null)
    .sort((a, b) => (a.nilaiMin ?? 0) - (b.nilaiMin ?? 0));
  const logam = (nama: string) => (/gold|emas/i.test(nama) ? "emas" : /silver|perak/i.test(nama) ? "perak" : /bronze|perunggu/i.test(nama) ? "perunggu" : "lain");
  const totalDaftar = rak.reduce((n, r) => n + r.token.length, 0);

  return (
    <section aria-labelledby="seri-rak-judul">
      <div className="shell py-14 md:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="seri-rak-judul" className="font-serif text-title text-[var(--ink)]">
              {en ? "Winners by year" : "Pemenang tiap tahun"}
            </h2>
            <p className="mt-2 text-[14.5px] text-[var(--ink-muted)]">
              {en
                ? `${totalDaftar} official winner lists across ${rak.length} years. Each medal opens one list.`
                : `${totalDaftar} daftar pemenang resmi dari ${rak.length} tahun. Tiap medali membuka satu daftar.`}
            </p>
          </div>
          <ul className="flex flex-wrap gap-4 text-[12.5px] text-[var(--ink-muted)]" aria-label={en ? "Legend" : "Keterangan"}>
            {(["luring", "daring", "khusus"] as const).map((j) => (
              <li key={j} className="flex items-center gap-2">
                <span aria-hidden className={`seri-medali-mini seri-medali-${j}`} />
                {JENIS[j]}
              </li>
            ))}
          </ul>
        </div>

        {tangga.length > 1 && (
          <figure className="seri-tangga mb-12">
            <figcaption className="mb-3 text-[12px] font-bold tracking-[0.12em] text-[var(--ink-faint)] uppercase">
              {en ? "Medal thresholds (score 0–100)" : "Ambang medali (nilai 0–100)"}
            </figcaption>
            <div className="seri-tangga-batang">
              {tangga.map((a) => (
                <span
                  key={a.nama}
                  className={`seri-tangga-ruas seri-logam-${logam(a.nama)}`}
                  style={{ flexGrow: Math.max(1, (a.nilaiMaks ?? 0) - (a.nilaiMin ?? 0)) }}
                >
                  <span className="seri-tangga-nama">{a.nama}</span>
                  <span className="seri-tangga-nilai tnum">
                    {Math.floor(a.nilaiMin ?? 0)}–{Math.floor(a.nilaiMaks ?? 0)}
                  </span>
                </span>
              ))}
            </div>
          </figure>
        )}

        <ol className="flex flex-col gap-3">
          {rak.map((r) => (
            <li key={r.tahun} className="seri-rak">
              <Link href={`/events/series/${slug}/${r.tahun}`} className="seri-rak-papan tnum font-serif">
                {r.tahun}
              </Link>
              <ul className="seri-rak-bilah tanpa-scrollbar">
                {r.token.map((t, i) => {
                  /* Label grup jalur di awal tiap kelompok luring / daring;
                     medalinya cukup menyebut jenjang. */
                  const awalGrup = t.jenis !== "khusus" && r.token[i - 1]?.jenis !== t.jenis;
                  return [
                    awalGrup && (
                      <li key={`grup-${t.jenis}`} aria-hidden className="seri-rak-grup">
                        {JENIS[t.jenis]}
                      </li>
                    ),
                    <li key={t.url}>
                      <a
                        href={t.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`seri-medali seri-medali-${t.jenis}`}
                        title={`${t.judul} · ${JENIS[t.jenis]}`}
                      >
                        <span aria-hidden className="seri-medali-pita" />
                        <span aria-hidden className="seri-medali-cakram" data-panjang={t.singkat.length > 4 ? "" : undefined}>
                          {t.singkat}
                        </span>
                        <span className="seri-medali-label">
                          {t.judul}
                          <span className="sr-only"> · {JENIS[t.jenis]} · {r.tahun}</span>
                        </span>
                      </a>
                    </li>,
                  ];
                })}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
