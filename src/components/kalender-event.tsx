"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { awalEvent, type EventModa, type Rentang } from "@/lib/kalender";
import { judul } from "@/lib/judul";

/**
 * Kalender berorientasi EVENT (2026-12-01) — bahasa yang sudah dipakai IYSA
 * di poster "IYSA Event Calendar": per event, kapan KOMPETISI DARING dan
 * kapan KOMPETISI LURING.
 *
 *  1. Ringkasan bulan — jumlah event, fase daring/luring, fase berikutnya.
 *  2. Lajur bulan — satu baris per event, dua pita: Daring dan Luring,
 *     berlabel rentang tanggalnya. Garis "hari ini" menembus semua lajur.
 *  3. Tabel tahun — Bulan · Event · Daring · Luring (seperti poster), bulan
 *     terpilih disorot, tiap event menaut ke halaman edisinya.
 */
export type Tonggak = "deadline" | "judging" | "ceremony" | "other";

export function jenisTonggak(judul: string): Tonggak {
  const j = judul.toLowerCase();
  if (/batas|deadline|tenggat|pengumpulan|submission|pembayaran|payment|pendaftaran|registration/.test(j)) return "deadline";
  if (/pembukaan|opening|penghargaan|award|penutupan|ceremony|upacara/.test(j)) return "ceremony";
  if (/juri|judging|penilaian|presentasi|ujian|exam|babak|round|final/.test(j)) return "judging";
  return "other";
}

export const WARNA_MODA = { daring: "#1f5fae", luring: "#2e9c97" } as const;
type Moda = keyof typeof WARNA_MODA;

export type LabelEvent = {
  daring: string;
  luring: string;
  kompetisiDaring: string;
  kompetisiLuring: string;
  ringkas: { event: string; berikut: string; berlangsung: string; tidakAda: string };
  hariLagi: (n: number) => string;
  hariIni: string;
  status: { berlangsung: string; selesai: string };
  bulan: string;
  event: string;
  batas: string;
  daftar: string;
  bayar: string;
  tabel: (tahun: number) => string;
  kosong: string;
};

const sisaHari = (tgl: string, hariIni: string) => Math.round((Date.parse(tgl) - Date.parse(hariIni)) / 86_400_000);
const kunci = (e: EventModa) => `${e.akronim}-${e.tahun}`;

export function KalenderEvent({
  hari, events, tahunan, tahun, hariIni, locale, label,
}: {
  /** Tanggal-tanggal bulan terpilih (YYYY-MM-DD). */
  hari: string[];
  /** Event yang fase daring/luringnya menyentuh bulan ini (sudah tersaring). */
  events: EventModa[];
  /** Semua event tahun ini (sudah tersaring) — untuk tabel. */
  tahunan: EventModa[];
  tahun: number;
  hariIni: string;
  locale: "id" | "en";
  label: LabelEvent;
}) {
  const loc = locale === "en" ? "en-GB" : "id-ID";
  const fmt = (t: string, o: Intl.DateTimeFormatOptions) => new Date(`${t}T00:00:00Z`).toLocaleDateString(loc, { ...o, timeZone: "UTC" });
  const teksRentang = (r: Rentang | null) => {
    if (!r) return "–";
    if (r.mulai === r.selesai) return fmt(r.mulai, { day: "numeric", month: "short" });
    return r.mulai.slice(0, 7) === r.selesai.slice(0, 7)
      ? `${Number(r.mulai.slice(8))}–${fmt(r.selesai, { day: "numeric", month: "short" })}`
      : `${fmt(r.mulai, { day: "numeric", month: "short" })} – ${fmt(r.selesai, { day: "numeric", month: "short" })}`;
  };
  const namaModa = (m: Moda) => (m === "daring" ? label.kompetisiDaring : label.kompetisiLuring);

  const [sorot, setSorot] = useState<string | null>(null);
  /* Tooltip di luar wadah lajur (fixed) — wadah itu bergulir mendatar. */
  const [tip, setTip] = useState<{ x: number; y: number; judul: string; isi: string; warna: string } | null>(null);
  useEffect(() => {
    if (!tip) return;
    const tutup = () => setTip(null);
    window.addEventListener("scroll", tutup, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", tutup, { capture: true });
  }, [tip]);

  const n = hari.length;
  const awal = hari[0], akhir = hari[n - 1];
  const adaHariIni = hariIni >= awal && hariIni <= akhir;
  const kiri = (t: string) => (((t < awal ? 1 : Number(t.slice(8, 10))) - 1) / n) * 100;
  const kanan = (t: string) => ((n - (t > akhir ? n : Number(t.slice(8, 10)))) / n) * 100;
  const menyentuh = (r: Rentang | null) => !!r && r.mulai <= akhir && r.selesai >= awal;

  /* Fase yang sedang berjalan, atau fase berikutnya. */
  const status = (e: EventModa) => {
    const fase = (["daring", "luring"] as const).flatMap((m) => (e[m] ? [[m, e[m]!] as const] : []));
    const jalan = fase.find(([, r]) => r.mulai <= hariIni && hariIni <= r.selesai);
    if (jalan) return { jenis: "berlangsung", teks: `${label.status.berlangsung} · ${label[jalan[0]]}` };
    const nanti = fase.filter(([, r]) => r.mulai > hariIni).sort((a, b) => a[1].mulai.localeCompare(b[1].mulai))[0];
    if (nanti) return { jenis: "nanti", teks: `${label[nanti[0]]} · ${label.hariLagi(sisaHari(nanti[1].mulai, hariIni))}` };
    return { jenis: "selesai", teks: label.status.selesai };
  };

  const urut = useMemo(() => [...events].sort((a, b) => awalEvent(a).localeCompare(awalEvent(b)) || a.akronim.localeCompare(b.akronim)), [events]);
  const berikut = urut
    .flatMap((e) => (["daring", "luring"] as const).flatMap((m) => (e[m] && e[m]!.mulai >= hariIni ? [{ e, m, r: e[m]! }] : [])))
    .sort((a, b) => a.r.mulai.localeCompare(b.r.mulai))[0] ?? null;
  const jumlahFase = (m: Moda) => urut.filter((e) => menyentuh(e[m])).length;
  const berlangsung = urut.filter((e) => status(e).jenis === "berlangsung").length;

  /* Tabel tahunan dikelompokkan menurut bulan fase pertama. */
  const perBulan = useMemo(() => {
    const m = new Map<string, EventModa[]>();
    for (const e of [...tahunan].sort((a, b) => awalEvent(a).localeCompare(awalEvent(b)) || a.akronim.localeCompare(b.akronim))) {
      const b = awalEvent(e).slice(0, 7);
      m.set(b, [...(m.get(b) ?? []), e]);
    }
    return [...m.entries()];
  }, [tahunan]);
  const bulanKini = awal.slice(0, 7);

  const tampilTip = (el: HTMLElement, judul: string, isi: string, warna: string) => {
    const r = el.getBoundingClientRect();
    const x = r.left + Math.min(r.width, 220) / 2;
    setTip({ x: Math.min(window.innerWidth - 130, Math.max(130, x)), y: r.top - 8, judul, isi, warna });
  };

  const LogoEvent = ({ e }: { e: EventModa }) =>
    e.logo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={e.logo} alt="" loading="lazy" className="kal-lajur-logo" />
    ) : (
      <span className="kal-lajur-logo" />
    );

  return (
    <div className="kal-event">
      {/* ── 1. Ringkasan ── */}
      <div className="kal-ringkas">
        <div className="kal-ringkas-ubin">
          <span className="tnum kal-ringkas-angka">{urut.length}</span>
          <span>{label.ringkas.event}</span>
        </div>
        <div className="kal-ringkas-ubin">
          <span className="kal-ringkas-moda">
            <span className="tnum" style={{ color: WARNA_MODA.daring }}>{jumlahFase("daring")}</span>
            <small>{label.daring}</small>
            <span aria-hidden className="text-[var(--line)]">/</span>
            <span className="tnum" style={{ color: WARNA_MODA.luring }}>{jumlahFase("luring")}</span>
            <small>{label.luring}</small>
          </span>
          <span>{berlangsung > 0 ? `${berlangsung} ${label.ringkas.berlangsung}` : label.ringkas.event}</span>
        </div>
        <div className="kal-ringkas-ubin is-lebar">
          <span className="eyebrow">{label.ringkas.berikut}</span>
          {berikut ? (
            <span className="mt-1 block text-[14px] leading-snug text-[var(--ink)]">
              <b>{berikut.e.akronim} {berikut.e.tahun}</b> · {namaModa(berikut.m)} {teksRentang(berikut.r)}
              <span className="tnum ml-1.5 font-bold" style={{ color: WARNA_MODA[berikut.m] }}>
                {sisaHari(berikut.r.mulai, hariIni) === 0 ? label.hariIni : label.hariLagi(sisaHari(berikut.r.mulai, hariIni))}
              </span>
            </span>
          ) : (
            <span className="mt-1 block text-[14px] text-[var(--ink-muted)]">{label.ringkas.tidakAda}</span>
          )}
        </div>
        <ul className="kal-legenda" aria-label="Legenda">
          <li><span style={{ background: WARNA_MODA.daring }} />{label.kompetisiDaring}</li>
          <li><span style={{ background: WARNA_MODA.luring }} />{label.kompetisiLuring}</li>
        </ul>
      </div>

      {/* ── 2. Lajur bulan ── */}
      {urut.length === 0 ? (
        <p className="kartu p-8 text-center text-[14.5px] text-[var(--ink-muted)]">{label.kosong}</p>
      ) : (
        <div className="kal-lajur-wadah tanpa-scrollbar">
          <div className="kal-lajur" style={{ "--n": n } as CSSProperties}>
            <div className="kal-lajur-kepala">
              <span className="kal-lajur-sudut" />
              <div className="kal-lajur-hari">
                {hari.map((h) => {
                  const dw = new Date(`${h}T00:00:00Z`).getUTCDay();
                  return (
                    <span key={h} className={`${dw === 0 || dw === 6 ? "is-libur" : ""} ${h === hariIni ? "is-kini" : ""}`}>
                      <b className="tnum">{Number(h.slice(8, 10))}</b>
                      <small>{fmt(h, { weekday: "narrow" })}</small>
                    </span>
                  );
                })}
              </div>
            </div>

            {urut.map((e) => {
              const k = kunci(e);
              const st = status(e);
              return (
                <div key={k} className={`kal-lajur-baris ${sorot === k ? "is-sorot" : ""}`} onPointerEnter={() => setSorot(k)} onPointerLeave={() => setSorot(null)}>
                  <Link href={`/events/series/${e.seri}/${e.tahun}`} className="kal-lajur-nama">
                    <LogoEvent e={e} />
                    <span className="min-w-0">
                      <b className="block truncate text-[13px] text-[var(--ink)]">{e.akronim} <span className="tnum font-semibold text-[var(--ink-faint)]">{e.tahun}</span></b>
                      <span className={`kal-status is-${st.jenis}`}>{st.teks}</span>
                    </span>
                  </Link>
                  <div className="kal-lajur-trek is-moda">
                    {adaHariIni && <span aria-hidden className="kal-garis-kini" style={{ left: `${((Number(hariIni.slice(8, 10)) - 0.5) / n) * 100}%` }} />}
                    {(["daring", "luring"] as const).map((m) => {
                      const r = e[m];
                      if (!r || !menyentuh(r)) return null;
                      const isi = `${namaModa(m)}: ${teksRentang(r)}${m === "luring" && e.lokasi ? ` · ${e.lokasi}` : ""}`;
                      return (
                        <button
                          key={m}
                          type="button"
                          className={`kal-fase is-${m} ${r.selesai < hariIni ? "is-lewat" : ""}`}
                          style={{ left: `${kiri(r.mulai)}%`, right: `${kanan(r.selesai)}%`, "--w": WARNA_MODA[m] } as CSSProperties}
                          data-lanjut-kiri={r.mulai < awal ? "" : undefined}
                          data-lanjut-kanan={r.selesai > akhir ? "" : undefined}
                          data-label-luar={100 - kiri(r.mulai) - kanan(r.selesai) < 16 ? (kiri(r.mulai) > 60 ? "kiri" : "kanan") : undefined}
                          aria-label={`${e.akronim} ${e.tahun} — ${isi}`}
                          onPointerEnter={(ev) => tampilTip(ev.currentTarget, `${e.akronim} ${e.tahun}`, isi, WARNA_MODA[m])}
                          onFocus={(ev) => tampilTip(ev.currentTarget, `${e.akronim} ${e.tahun}`, isi, WARNA_MODA[m])}
                          onPointerLeave={() => setTip(null)}
                          onBlur={() => setTip(null)}
                        >
                          <span className="kal-fase-label">{label[m]} · <span className="tnum">{teksRentang(r)}</span></span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 3. Tabel tahun (seperti poster IYSA Event Calendar) ── */}
      {perBulan.length > 0 && (
        <section aria-label={label.tabel(tahun)} className="kal-tabel">
          <h2 className="mb-4 font-serif text-[clamp(1.4rem,1.1rem+1vw,1.9rem)] text-[var(--ink)]">{judul(label.tabel(tahun))}</h2>
          <div className="kal-tabel-kepala" aria-hidden>
            <span>{label.bulan}</span>
            <span>{label.event}</span>
            <span>{label.batas}</span>
            <span>{label.kompetisiDaring}</span>
            <span>{label.kompetisiLuring}</span>
            <span />
          </div>
          {perBulan.map(([b, daftar]) => (
            <div key={b} className={`kal-tabel-bulan ${b === bulanKini ? "is-kini" : ""}`}>
              <Link href={`/calendar?month=${b}`} className="kal-tabel-nama-bulan">
                <span>{fmt(`${b}-01`, { month: "long" })}</span>
                <small className="tnum">{daftar.length} event</small>
              </Link>
              <ul>
                {daftar.map((e) => {
                  const st = status(e);
                  return (
                    <li key={kunci(e)} className={`kal-tabel-baris is-${st.jenis}`}>
                      <Link href={`/events/series/${e.seri}/${e.tahun}`} className="kal-tabel-event">
                        <LogoEvent e={e} />
                        <span className="min-w-0">
                          <b className="block text-[14px] text-[var(--ink)]">{e.akronim} <span className="tnum text-[var(--ink-faint)]">{e.tahun}</span></b>
                          <span className="block truncate text-[12px] text-[var(--ink-muted)]">{e.nama}</span>
                        </span>
                      </Link>
                      {/* Batas pendaftaran & pembayaran (data "Batas pendaftaran & pembayaran" dasbor). */}
                      <span className="kal-tabel-sel is-batas" style={{ "--w": "#ef5138" } as CSSProperties} data-kosong={e.batasDaftar ? undefined : ""}>
                        <small>{label.daftar}</small>
                        <span className="tnum">{e.batasDaftar ? fmt(e.batasDaftar, { day: "numeric", month: "short" }) : "–"}</span>
                        {e.batasBayar && <em className="tnum">{label.bayar} {fmt(e.batasBayar, { day: "numeric", month: "short" })}</em>}
                      </span>
                      {(["daring", "luring"] as const).map((m) => (
                        <span key={m} className="kal-tabel-sel" style={{ "--w": WARNA_MODA[m] } as CSSProperties} data-kosong={e[m] ? undefined : ""}>
                          <small>{label[m]}</small>
                          <span className="tnum">{teksRentang(e[m])}</span>
                          {m === "luring" && e.luring && e.lokasi && <em>{e.lokasi}</em>}
                        </span>
                      ))}
                      <span className={`kal-status is-${st.jenis}`}>{st.teks}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      )}

      {tip && (
        <div role="tooltip" className="kal-tip" style={{ left: tip.x, top: tip.y, "--w": tip.warna } as CSSProperties}>
          <b>{tip.judul}</b>
          <span className="block">{tip.isi}</span>
        </div>
      )}
    </div>
  );
}
