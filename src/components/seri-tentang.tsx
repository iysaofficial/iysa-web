import type { DetailEdisi } from "@/lib/edisi-detail";

/**
 * "Tentang" seri — susunan editorial (2026-12-01).
 *
 * Kiri: visi sebagai kutipan besar, latar dengan huruf awal raksasa, tujuan
 * bernomor. Kanan: AWAN KATEGORI — chip yang ukurannya mengikuti jumlah tim
 * pendaftar di edisi berjalan (data `peserta.per_kategori`), jadi pengunjung
 * langsung melihat bidang mana yang paling ramai. Tanpa angka pendaftar,
 * awannya rata. Di bawahnya sidik seri: tahun pertama, jumlah edisi, jenjang.
 */
export function SeriTentang({
  detail,
  akronim,
  locale,
  sidik,
}: {
  detail: DetailEdisi;
  akronim: string;
  locale: string;
  sidik: { label: string; nilai: string }[];
}) {
  const en = locale === "en";
  const paragraf = (detail.latar ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).slice(0, 2);
  const hitung = new Map((detail.peserta?.perKategori ?? []).map((k) => [k.kategori.toLowerCase(), k.tim]));
  const maks = Math.max(0, ...hitung.values());
  const kategori = detail.kategori
    .map((k) => ({ ...k, tim: hitung.get(k.nama.toLowerCase()) ?? 0 }))
    .sort((a, b) => b.tim - a.tim || a.nama.localeCompare(b.nama));
  /* Empat tingkat ukuran; tanpa data pendaftar semuanya tingkat tengah. */
  const tingkat = (tim: number) => (maks === 0 ? 2 : tim === 0 ? 1 : Math.min(4, 1 + Math.ceil((tim / maks) * 3)));

  return (
    <section className="border-y border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]" aria-labelledby="seri-tentang-judul">
      <div className="shell py-14 md:py-20">
        <h2 id="seri-tentang-judul" className="font-serif text-title text-[var(--ink)]">
          {en ? `About ${akronim}` : `Tentang ${akronim}`}
        </h2>
        <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            {detail.visi && (
              <figure className="seri-kutip">
                <blockquote className="font-serif text-[clamp(21px,2.4vw,27px)] leading-[1.35] text-[var(--navy)]">
                  {detail.visi}
                </blockquote>
                <figcaption className="mt-3 text-[12px] font-bold tracking-[0.12em] text-[var(--ink-faint)] uppercase">
                  {en ? "Vision" : "Visi"}
                </figcaption>
              </figure>
            )}
            {paragraf.length > 0 && (
              <div className={`prose-ink seri-latar text-[16px] leading-relaxed ${detail.visi ? "mt-9" : ""}`}>
                {paragraf.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            )}
            {detail.tujuan.length > 0 && (
              <div className="mt-10">
                <h3 className="text-[12px] font-bold tracking-[0.12em] text-[var(--ink-faint)] uppercase">
                  {en ? "Objectives" : "Tujuan"}
                </h3>
                <ol className="seri-tujuan mt-4">
                  {detail.tujuan.map((x, i) => (
                    <li key={i}>
                      <span aria-hidden className="seri-tujuan-no tnum font-serif">{String(i + 1).padStart(2, "0")}</span>
                      <span>{x}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-10 lg:col-span-5">
            {kategori.length > 0 && (
              <div>
                <h3 className="text-[12px] font-bold tracking-[0.12em] text-[var(--ink-faint)] uppercase">
                  {en ? "Competition categories" : "Kategori lomba"}
                </h3>
                <ul className="seri-awan mt-4">
                  {kategori.map((k) => (
                    <li key={k.nama} data-tingkat={tingkat(k.tim)} title={k.keterangan ?? undefined}>
                      <span>{k.nama}</span>
                      {k.tim > 0 && (
                        <span className="seri-awan-angka tnum" aria-label={en ? `${k.tim} teams` : `${k.tim} tim`}>
                          {k.tim}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {maks > 0 && (
                  <p className="mt-3 text-[12px] text-[var(--ink-faint)]">
                    {en
                      ? `Size and number: teams registered for ${detail.akronim} ${detail.tahun}.`
                      : `Ukuran & angka: tim yang mendaftar di ${detail.akronim} ${detail.tahun}.`}
                  </p>
                )}
              </div>
            )}

            {sidik.length > 0 && (
              <dl className="seri-sidik">
                {sidik.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>{s.nilai}</dd>
                  </div>
                ))}
              </dl>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
