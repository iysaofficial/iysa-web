import { Link } from "@/i18n/navigation";
import { KosongSaring } from "@/components/penyaring-daftar";
import { RakGeser } from "@/components/newsletter-klien";
import { nilaiSaring } from "@/lib/indeks-cari";
import { judul } from "@/lib/judul";
import type { TeksNewsletter } from "@/lib/teks-newsletter";

export type KartuTerbitan = {
  slug: string;
  judul: string;
  label: string;
  tahun: number;
  bulan: number | null;
  batch: number | null;
  sampul: string | null;
  halaman: number | null;
  /** "monthly" | "batch" | "other" — kunci filter `type`. */
  jenis: string;
  /** Kode bahasa terbitan ("id", "en"); kunci filter `language`. */
  bahasa: string[];
  /** Indeks pencarian dari halaman server (`indeksCari`). */
  cari: string;
};

/**
 * RAK ARSIP (2026-12-02) — terbitan dikelompokkan per tahun, tiap tahun satu
 * rak majalah: sampul berdiri di atas bilah rak dan bisa digeser mendatar.
 *
 * Di kiri tiap rak ada "kartu tahun" yang mengolah datanya: jumlah terbitan,
 * total halaman, dan peta 12 bulan (bulan yang terbit menyala, edisi batch
 * jadi kapsul B1–B4) — jadi celah arsip terbaca sekilas tanpa membuka apa pun.
 *
 * Standar daftar data tetap: tiap sampul `data-item` + `data-cari` +
 * `data-f-*`, tiap rak `data-item-grup` (hilang bila tersaring habis).
 */
export function NewsletterRak({
  terbitan, teks, wadah,
}: {
  terbitan: KartuTerbitan[];
  teks: TeksNewsletter;
  wadah: string;
}) {
  const perTahun = new Map<number, KartuTerbitan[]>();
  for (const t of terbitan) perTahun.set(t.tahun, [...(perTahun.get(t.tahun) ?? []), t]);

  return (
    <div id={wadah} className="flex flex-col gap-6 md:gap-8">
      <KosongSaring />
      {[...perTahun.entries()].map(([tahun, isi]) => {
        const halaman = isi.reduce((s, t) => s + (t.halaman ?? 0), 0);
        const bulanTerbit = new Set(isi.map((t) => t.bulan).filter(Boolean));
        const batch = isi.filter((t) => t.batch).map((t) => t.batch!).sort((a, b) => a - b);
        return (
          <section key={tahun} data-item-grup className="nl-rak" aria-labelledby={`rak-${tahun}`}>
            <header className="nl-rak-kepala">
              <h3 id={`rak-${tahun}`} className="nl-tahun tnum">{tahun}</h3>
              <p className="text-[13px] text-[var(--ink-muted)]">{teks.tahunMeta(isi.length, halaman)}</p>
              <ol className="nl-peta-bulan" aria-hidden>
                {teks.bulanSingkat.map((b, i) => (
                  <li key={b} data-ada={bulanTerbit.has(i + 1) ? "" : undefined} title={b}>{b.charAt(0)}</li>
                ))}
              </ol>
              {batch.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1" aria-hidden>
                  {batch.map((b) => <span key={b} className="nl-batch">B{b}</span>)}
                </p>
              )}
            </header>

            <RakGeser label={{ kiri: teks.geserKiri, kanan: teks.geserKanan }}>
              <ul className="nl-rak-isi">
                {isi.map((t, i) => (
                  <li key={t.slug} data-item="" data-cari={t.cari}
                    data-f-year={nilaiSaring(String(t.tahun))}
                    data-f-type={nilaiSaring(t.jenis)}
                    data-f-language={nilaiSaring(...t.bahasa)}>
                    <Link href={`/newsletter/${t.slug}`} className="nl-sampul-tautan group" data-slug={t.slug}
                      aria-label={`${judul(t.judul)}${t.halaman ? ` · ${teks.halPanjang(t.halaman)}` : ""}`}>
                      <span className="nl-sampul">
                        {t.sampul ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.sampul} alt="" loading={i < 6 ? "eager" : "lazy"} decoding="async" width={320} height={427} />
                        ) : (
                          <span className="grid h-full place-items-center px-3 text-center font-serif text-[13px] text-[var(--ink-faint)]">{t.label}</span>
                        )}
                      </span>
                      <span className="nl-sampul-label">
                        {t.batch ? `Batch ${t.batch}` : t.bulan ? teks.bulanSingkat[t.bulan - 1] : t.label}
                        {t.halaman ? <span className="text-[var(--ink-faint)]"> · {teks.hal(t.halaman)}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </RakGeser>
          </section>
        );
      })}
    </div>
  );
}
