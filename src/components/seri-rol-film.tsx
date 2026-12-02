import { BukaFoto } from "./seri-penampil";
import { gambarDashboard } from "@/lib/dashboard-event";
import type { FotoSeri } from "@/lib/seri-olah";
import { OrbitHias } from "./orbit-hias";

/**
 * "Rol film" — kilas balik foto dokumentasi seluruh edisi (2026-12-01).
 *
 * Panel navy berlubang film di tepi atas & bawah; di dalamnya mozaik foto
 * yang dipilih BERGILIR antartahun (tiap edisi terwakili). Tiap bingkai diberi
 * cap tahun seperti stempel tanggal di cetakan foto, dan berujung ke halaman
 * edisinya. Bingkai pertama besar, sisanya kecil; di ponsel mozaiknya jadi
 * jalur geser.
 *
 * Gambar memakai lebar proxy yang sah saja (320 / 640 / 960) dan dimuat
 * malas — seksi ini selalu di bawah lipatan.
 */
export function SeriRolFilm({
  foto,
  total,
  jumlahTahun,
  akronim,
  locale,
}: {
  foto: FotoSeri[];
  total: number;
  jumlahTahun: number;
  akronim: string;
  slug?: string;
  locale: string;
}) {
  const en = locale === "en";
  return (
    <section className="wadah-panel py-6 md:py-10" aria-labelledby="seri-rol-judul">
      <div className="panel-orbit tema-navy seri-rol">
        <OrbitHias ukuran={520} durasi={110} nada="terang" className="-right-48 -bottom-60 opacity-20" />
        <div className="relative px-5 py-12 md:px-10 md:py-14">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="seri-rol-judul" className="font-serif text-title text-white">
                {en ? "Flashback" : "Kilas balik"}
              </h2>
              <p className="mt-2 max-w-[52ch] text-[14.5px] text-[var(--ink-muted)]">
                {en
                  ? `Moments from ${jumlahTahun} ${akronim} editions, as recorded by the committee.`
                  : `Momen dari ${jumlahTahun} edisi ${akronim}, terekam panitia.`}
              </p>
            </div>
            <p className="seri-rol-hitung">
              <span className="tnum font-serif">{total}</span>
              <span>{en ? "documentation photos" : "foto dokumentasi"}</span>
            </p>
          </div>

          <ul className="seri-rol-mozaik tanpa-scrollbar">
            {foto.map((f, i) => {
              const besar = i === 0;
              return (
                <li key={f.gambar} className={besar ? "seri-rol-besar" : undefined}>
                  <BukaFoto gambar={f.gambar} className="seri-rol-bingkai group" label={`${en ? "View photo" : "Lihat foto"} ${akronim} ${f.tahun}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gambarDashboard(f.gambar, besar ? 640 : 320)}
                      srcSet={
                        besar
                          ? `${gambarDashboard(f.gambar, 640)} 640w, ${gambarDashboard(f.gambar, 960)} 960w`
                          : `${gambarDashboard(f.gambar, 320)} 320w, ${gambarDashboard(f.gambar, 640)} 640w`
                      }
                      sizes={besar ? "(min-width: 1024px) 46vw, 80vw" : "(min-width: 1024px) 22vw, 60vw"}
                      alt={f.label ? "" : `${akronim} ${f.tahun}`}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="seri-rol-cap tnum">{f.tahun}</span>
                    {f.label && <span className="seri-rol-label"><span>{f.label}</span></span>}
                    <span aria-hidden className="ikon-perbesar">⤢</span>
                  </BukaFoto>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
