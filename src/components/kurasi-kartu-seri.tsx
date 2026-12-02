import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { SeriKurasi } from "@/lib/kurasi";
import { LABEL_TAHAP, formatSkor, tercatat, type ProfilSeri } from "@/lib/kurasi-olah";
import { DeretBintang, LogoSeri } from "./kurasi-dasar";

/**
 * Kartu satu seri di daftar kurasi (2026-12-01).
 *
 * Menggantikan kartu lama yang menumpuk tujuh chip tahun. Isinya diolah:
 *   - CINCIN LIMA RUAS di sekeliling logo = lima langkah edisi terbaru,
 *     tiap ruas berwarna menurut keadaannya;
 *   - satu baris status ringkas (tahap berjalan atau "Terkurasi 2026");
 *   - JEJAK EDISI: satu batang per tahun, tingginya mengikuti skor Puspresnas
 *     (edisi tanpa skor digambar setinggi sedang, persiapan putus-putus),
 *     plus lencana bintang terbaik.
 */

const R = 29;
const PUSAT = 32;
function ruas(i: number, total: number) {
  const celah = 9; // derajat
  const a0 = ((-90 + (i * 360) / total + celah / 2) * Math.PI) / 180;
  const a1 = ((-90 + ((i + 1) * 360) / total - celah / 2) * Math.PI) / 180;
  const p = (a: number) => `${(PUSAT + R * Math.cos(a)).toFixed(2)} ${(PUSAT + R * Math.sin(a)).toFixed(2)}`;
  return `M ${p(a0)} A ${R} ${R} 0 0 1 ${p(a1)}`;
}

export function KartuSeriKurasi({ s, p, locale, atribut, padat = false }: {
  s: SeriKurasi; p: ProfilSeri; locale: Locale; atribut: Record<string, string>;
  /** Kartu ringkas tanpa baris status (kelompok "menyiapkan pengajuan":
      judul kelompoknya sudah menyebut statusnya). */
  padat?: boolean;
}) {
  const en = locale === "en";
  const e = p.terbaru;
  const langkah = e?.isi ?? [];
  const tahap = p.tahapKini;
  const terakhirTercatat = [...langkah].reverse().find(tercatat);

  const status =
    tahap === "curated" ? (en ? `Curated ${e?.tahun}` : `Terkurasi ${e?.tahun}`)
    : tahap === "preparing" ? (en ? `${e?.tahun} · preparing submission` : `${e?.tahun} · menyiapkan pengajuan`)
    : `${e?.tahun} · ${en ? "step" : "langkah"} ${tahap}/5 · ${LABEL_TAHAP[tahap][locale]}`;
  const nadaStatus = tahap === "curated" ? "selesai" : tahap === "preparing" ? "belum" : "berjalan";

  /* Skor Puspresnas IYSA berkisar 30–70; skala dipusatkan di rentang itu
     supaya beda antar edisi terlihat, dibatasi 10–34px. */
  const tinggi = (j: ProfilSeri["jejak"][number]) =>
    j.skor ? Math.round(Math.min(34, Math.max(10, 10 + ((j.skor - 30) / 40) * 24))) : j.tahap === "curated" ? 14 : 8;

  return (
    <li className="flex" {...atribut}>
      <Link href={`/curation/${s.slug}`} className={`kartu kartu-seri-kurasi group flex h-full w-full flex-col ${padat ? "gap-4 p-5" : "gap-5 p-5 md:p-6"}`} data-padat={padat ? "" : undefined}>
        <div className="jarak-lekuk flex items-center gap-4">
          <span className="cincin-seri" data-tahap={tahap}>
            <svg viewBox="0 0 64 64" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
              {(langkah.length ? langkah : Array.from({ length: 5 })).map((k, i, arr) => {
                const lk = k as (typeof langkah)[number] | undefined;
                const nada = lk && tercatat(lk) ? lk.nada : "belum";
                return <path key={i} d={ruas(i, arr.length)} className="cincin-ruas" data-nada={nada} />;
              })}
            </svg>
            <LogoSeri logo={s.logo} akronim={s.akronim} ukuran={52} className="relative" />
          </span>
          <div className="min-w-0">
            <p className="font-sans text-[11.5px] font-bold tracking-[0.08em] text-[var(--ink-faint)]">{s.akronim}</p>
            <p className={`font-serif ${padat ? "text-[15px]" : "text-[16px]"} leading-snug font-bold text-[var(--ink)] group-hover:text-[var(--navy)]`}>{s.nama}</p>
          </div>
        </div>

        {!padat && <div className="text-[13px] leading-snug">
          <p className="flex items-start gap-2 text-[var(--ink)]">
            <span aria-hidden className={`titik-elektron mt-[5px] ${nadaStatus === "berjalan" ? "hidup" : ""}`} data-nada={nadaStatus} />
            <span>{status}</span>
          </p>
          {nadaStatus === "berjalan" && terakhirTercatat?.status && (
            <p className="mt-1 pl-4 text-[12.5px] text-[var(--ink-muted)]">{terakhirTercatat.status}</p>
          )}
        </div>}

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-[var(--line)] pt-4">
          <ol className="jejak-edisi" aria-label={(en ? "Editions: " : "Edisi: ") + p.jejak.map((j) =>
            `${j.tahun} ${LABEL_TAHAP[j.tahap][locale]}${j.bintang ? ` ${j.bintang}★` : ""}`).join(", ")}>
            {p.jejak.map((j) => (
              <li key={j.tahun} className="jejak-edisi-item" data-tahap={j.tahap}
                data-terbaik={p.terbaik?.tahun === j.tahun ? "" : undefined}
                title={`${j.tahun} · ${LABEL_TAHAP[j.tahap][locale]}${j.bintang ? ` · ${"★".repeat(j.bintang)}` : ""}${j.skor ? ` · ${formatSkor(j.skor, locale)}` : ""}`}>
                <span aria-hidden className="jejak-edisi-batang" style={{ "--tinggi": `${tinggi(j)}px` } as CSSProperties} />
                <span aria-hidden className="tnum jejak-edisi-tahun">’{j.tahun.slice(2)}</span>
              </li>
            ))}
          </ol>
          {p.terbaik?.bintang ? (
            <span className="lencana-bintang">
              <DeretBintang n={p.terbaik.bintang} ukuran="h-3 w-3" label={en ? `Best: ${p.terbaik.bintang} stars` : `Terbaik: ${p.terbaik.bintang} bintang`} />
              {p.terbaik.skor && <span className="tnum font-sans text-[11.5px] font-bold text-[var(--ink-muted)]">{formatSkor(p.terbaik.skor, locale)} · {p.terbaik.tahun}</span>}
            </span>
          ) : p.terkurasi > 0 ? (
            <span className="text-right text-[12px] leading-tight text-[var(--ink-faint)]">
              <span className="tnum block font-serif text-[20px] text-[var(--ink)]">{p.terkurasi}×</span>
              {en ? "curated" : "terkurasi"}
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
