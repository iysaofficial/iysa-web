"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as KeyboardEventReact, type RefObject } from "react";
import { useLocale } from "next-intl";
import { OrbitHias } from "./orbit-hias";
import { TeksRingan } from "./teks-ringan";
import {
  WA_KANTOR, bersihkanGalat, bukaObrolan, kirimPesan, mintaStaf, mulaiObrolan, percakapanBaru, tandaiDilihat, tutupObrolan,
  ulangiPesan, useObrolan, type Pesan,
} from "@/lib/obrolan";

/**
 * Dok melayang kanan bawah + live chat (2026-12-02).
 *
 * ── Satu dok, bukan dua gelembung ───────────────────────────────────────
 * Pemilik mengeluhkan gelembung yang saling bertabrakan. Sekarang SATU wadah
 * `position: fixed` di kanan bawah; isinya tersusun vertikal: slot atas
 * (`#dok-slot` — pil Merch IYSA di beranda dipasang ke sini lewat portal oleh
 * merch-panel.tsx) lalu peluncur chat sebagai tombol utama. Karena keduanya
 * anak flex yang sama, mereka tidak mungkin bertumpuk di lebar berapa pun.
 * Dok disembunyikan saat menu ponsel (#menu-ponsel) terbuka, dan pil merch
 * minggir saat panel chat terbuka.
 *
 * ── Panel ───────────────────────────────────────────────────────────────
 * Layar lebar: panel mengambang di atas peluncur. Ponsel: lembar bawah
 * dengan tirai. Dialog modal: fokus terkurung, Esc menutup, fokus kembali ke
 * peluncur; pesan baru diumumkan `aria-live`. Daftar pesan bergulir sendiri
 * (`data-lenis-prevent` supaya roda tetikus tidak diambil Lenis).
 */
type Teks = ReturnType<typeof teks>;
function teks(en: boolean) {
  return en ? {
    buka: "Open chat with IYSA", tutup: "Close chat", judul: "IYSA Assistant", staf: "Talk to staff", kirim: "Send",
    ketik: "Type your question…", mengetik: "typing", aiKet: "AI assistant · may be inaccurate. Never share passwords or OTP codes.",
    online: "Staff online", offline: "Staff reply during office hours", menunggu: "Waiting for staff…", terhubung: (n: string | null) => `Chatting with ${n ?? "IYSA staff"}`,
    selesai: "Conversation closed", disiapkan: "Chat is being prepared", disiapkanKet: "Our live chat is almost ready. In the meantime, reach us on WhatsApp — we reply during office hours.",
    mati: "Live chat is offline", matiKet: "Live chat is currently turned off. Please reach us on WhatsApp.", wa: "Chat on WhatsApp", baru: "New conversation",
    gagal: "Not sent — tap to retry", memuat: "Connecting…", stafKet: "Prefer a person? Our staff will reply here.", stafSudah: "Staff have been notified",
    batas: (n: number) => `${n} characters left`, belum: (n: number) => `${n} unread`, anda: "You", sistem: "Info",
  } : {
    buka: "Buka chat dengan IYSA", tutup: "Tutup chat", judul: "Asisten IYSA", staf: "Bicara dengan staf", kirim: "Kirim",
    ketik: "Tulis pertanyaan Anda…", mengetik: "sedang mengetik", aiKet: "Asisten AI · bisa keliru. Jangan pernah membagikan kata sandi atau kode OTP.",
    online: "Staf sedang online", offline: "Staf membalas pada jam kerja", menunggu: "Menunggu staf…", terhubung: (n: string | null) => `Terhubung dengan ${n ?? "staf IYSA"}`,
    selesai: "Percakapan ditutup", disiapkan: "Chat sedang disiapkan", disiapkanKet: "Live chat kami hampir siap. Sementara itu, hubungi kami lewat WhatsApp — kami membalas pada jam kerja.",
    mati: "Live chat sedang nonaktif", matiKet: "Live chat sedang dimatikan. Silakan hubungi kami lewat WhatsApp.", wa: "Chat lewat WhatsApp", baru: "Percakapan baru",
    gagal: "Belum terkirim — ketuk untuk ulangi", memuat: "Menyambungkan…", stafKet: "Lebih suka dengan orang? Staf kami akan membalas di sini.", stafSudah: "Staf sudah dikabari",
    batas: (n: number) => `sisa ${n} karakter`, belum: (n: number) => `${n} belum dibaca`, anda: "Anda", sistem: "Info",
  };
}

const jamPesan = (iso: string, en: boolean) => new Date(iso).toLocaleTimeString(en ? "en-GB" : "id-ID", { hour: "2-digit", minute: "2-digit" });

function IkonChat() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12.5a7.5 7.5 0 0 1-11.2 6.5L4 20l1.1-4.3A7.5 7.5 0 1 1 20 12.5Z" />
      <path d="M8.6 11.2h.01M12 11.2h.01M15.4 11.2h.01" strokeWidth="2.6" />
    </svg>
  );
}
function IkonKirim() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}
function IkonStaf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13.5" width="4" height="6" rx="1.6" /><rect x="17" y="13.5" width="4" height="6" rx="1.6" /><path d="M19 19.5c0 1.4-2 2-5 2" />
    </svg>
  );
}

function Gelembung({ p, en, T }: { p: Pesan; en: boolean; T: Teks }) {
  if (p.oleh === "sistem") {
    return <li className="obrolan-sistem"><span><TeksRingan teks={p.isi} /></span></li>;
  }
  const saya = p.oleh === "pengunjung";
  const label = saya ? T.anda : p.oleh === "staf" ? `${p.nama ?? "Staf"} · IYSA` : T.judul;
  const isi = (
    <>
      <span className="sr-only">{label}: </span>
      <div className="obrolan-isi"><TeksRingan teks={p.isi} /></div>
      <span className="obrolan-waktu" aria-hidden>
        {p.oleh === "staf" && <b>{p.nama ?? "Staf"}</b>}
        {p.gagal ? T.gagal : p.sementara ? "…" : jamPesan(p.dibuat, en)}
      </span>
    </>
  );
  return (
    <li className={`obrolan-baris ${saya ? "is-saya" : ""} is-${p.oleh}`}>
      {p.gagal ? (
        <button type="button" className="obrolan-gelembung is-gagal" onClick={() => void ulangiPesan(p)}>{isi}</button>
      ) : (
        <div className="obrolan-gelembung">{isi}</div>
      )}
    </li>
  );
}

/**
 * Intro "amuba" dok (2026-12-02, permintaan pemilik): mula-mula BENAR-BENAR
 * satu gelembung, lalu membelah diri jadi dua — peluncur chat dan pil Merch —
 * seperti sel. Teknik baku "gooey": dua gumpalan di satu lapisan bertapis SVG
 * (blur + matriks alfa) sehingga di antara keduanya terbentuk leher lendir yang
 * menipis lalu putus. Komponen asli disembunyikan (visibility) selama intro,
 * lalu tampil tepat di posisi gumpalan. Tanpa opacity; gerak dikurangi → lewati.
 */
type Kotak = { x: number; y: number; w: number; h: number };
function useAmuba(dok: RefObject<HTMLDivElement | null>, peluncur: RefObject<HTMLButtonElement | null>) {
  const [tahap, setTahap] = useState<"satu" | "belah" | "lahir" | null>(null);
  const [inti, setInti] = useState<Kotak | null>(null);
  const [anak, setAnak] = useState<Kotak | null>(null);
  const [pakai, setPakai] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const d = dok.current, p = peluncur.current;
    if (!d || !p) return;
    /* Koordinat LAYAR (bukan relatif dok): dok melebar ke kiri saat pil
       merch dipasang, tapi peluncur tetap di tempatnya di layar. */
    const relatif = (el: Element): Kotak => {
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height };
    };
    const t: number[] = [];
    /* Matikan dulu animasi masuk bawaan peluncur (data-amuba-pakai), baru
       ukur dua bingkai kemudian — kalau tidak, yang terukur adalah posisinya
       yang sedang tergeser/mengecil oleh animasi itu (gumpalan jatuh di luar layar). */
    let mulai = requestAnimationFrame(() => {
      setPakai(true);
      setTahap("satu");
      mulai = requestAnimationFrame(() => { mulai = requestAnimationFrame(() => {
      const k = relatif(p);
      setInti(k);
      setAnak(k);
      setTahap("satu");
      t.push(window.setTimeout(() => {
        const pil = d.querySelector(".dok-slot .merch-gelembung");
        if (!pil) {
          setTahap("lahir");
          t.push(window.setTimeout(() => setTahap(null), 520));
          return;
        }
        setTahap("belah");
        /* Satu bingkai di posisi inti dulu, baru ke sasaran → transisi jalan. */
        requestAnimationFrame(() => setAnak(relatif(pil)));
        t.push(window.setTimeout(() => setTahap("lahir"), 950));
        t.push(window.setTimeout(() => setTahap(null), 1500));
      }, 1250));
      }); });
    });
    return () => {
      cancelAnimationFrame(mulai);
      t.forEach(clearTimeout);
    };
  }, [dok, peluncur]);
  return { tahap, inti, anak, pakai };
}

function LapisAmuba({ tahap, inti, anak }: { tahap: "satu" | "belah" | "lahir" | null; inti: Kotak | null; anak: Kotak | null }) {
  if (!tahap || tahap === "lahir" || !inti || !anak) return null;
  /* Wilayah lapisan: kotak tetap di kiri-atas peluncur (cukup untuk pil),
     supaya tapis goo tidak dihitung selebar layar. */
  const W = 520, H = inti.h + 110;
  const kx = inti.x + inti.w + 40 - W, ky = inti.y - 60;
  const gaya = (k: Kotak) => ({ left: k.x - kx, top: k.y - ky, width: k.w, height: k.h });
  return (
    <div className="amuba" aria-hidden style={{ left: kx, top: ky, width: W, height: H }}>
      <svg width="0" height="0" className="absolute">
        <defs>
          <filter id="amuba-lendir">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="kabur" />
            <feColorMatrix in="kabur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="lendir" />
            <feComposite in="SourceGraphic" in2="lendir" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div className="amuba-lapis">
        <span className="amuba-gumpal is-anak" style={gaya(anak)} />
        <span className="amuba-gumpal is-inti" style={gaya(inti)} />
      </div>
    </div>
  );
}

export function ObrolanDok() {
  const en = useLocale() === "en";
  const T = useMemo(() => teks(en), [en]);
  const o = useObrolan();
  const [isi, setIsi] = useState("");
  const [lebar, setLebar] = useState(true);
  const panel = useRef<HTMLDivElement>(null);
  const daftar = useRef<HTMLOListElement>(null);
  const kolom = useRef<HTMLTextAreaElement>(null);
  const peluncur = useRef<HTMLButtonElement>(null);
  const dok = useRef<HTMLDivElement>(null);
  const amuba = useAmuba(dok, peluncur);
  const bahasa = en ? "en" : "id";

  /* Setelan & sesi lama dimuat saat situs tenang — tidak menahan muat halaman. */
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    const jalan = () => mulaiObrolan(bahasa);
    if (w.requestIdleCallback) w.requestIdleCallback(jalan, { timeout: 4000 });
    else setTimeout(jalan, 2500);
  }, [bahasa]);

  useEffect(() => {
    const mq = window.matchMedia("(width >= 48rem)");
    const ubah = () => setLebar(mq.matches);
    ubah();
    mq.addEventListener("change", ubah);
    return () => mq.removeEventListener("change", ubah);
  }, []);

  const tutup = useCallback(() => {
    tutupObrolan();
    requestAnimationFrame(() => peluncur.current?.focus({ preventScroll: true }));
  }, []);

  /* Panel terbuka: fokus ke kolom tulis, kunci gulir halaman di ponsel, Esc menutup, fokus terkurung. */
  useEffect(() => {
    if (!o.buka) return;
    const t = setTimeout(() => (kolom.current ?? panel.current)?.focus({ preventScroll: true }), 60);
    const kunci = !lebar;
    if (kunci) document.documentElement.style.overflow = "hidden";
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); tutup(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const bisa = [...panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),textarea,input,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!bisa.length) return;
      const awal = bisa[0];
      const akhir = bisa[bisa.length - 1];
      if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
      else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
      else if (!panel.current.contains(document.activeElement)) { e.preventDefault(); awal.focus(); }
    };
    window.addEventListener("keydown", tekan);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", tekan);
      if (kunci) document.documentElement.style.overflow = "";
    };
  }, [o.buka, lebar, tutup]);

  /* Gulir ke pesan terbaru saat ada pesan / potongan baru — hanya bila pembaca memang di bawah. */
  const diBawah = useRef(true);
  useLayoutEffect(() => {
    const el = daftar.current?.parentElement;
    if (el && diBawah.current) el.scrollTop = el.scrollHeight;
  }, [o.pesan.length, o.draf, o.mengetik, o.buka, o.fase]);

  useEffect(() => {
    if (!o.buka) return;
    const lihat = () => document.visibilityState === "visible" && tandaiDilihat();
    document.addEventListener("visibilitychange", lihat);
    return () => document.removeEventListener("visibilitychange", lihat);
  }, [o.buka]);

  /* Kolom tulis tumbuh sampai 5 baris. */
  useLayoutEffect(() => {
    const el = kolom.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [isi]);

  const batas = o.setelan?.batas_isi ?? 1000;
  const kirim = async (teksKirim = isi) => {
    const t = teksKirim.trim();
    if (!t || t.length > batas) return;
    if (teksKirim === isi) setIsi("");
    diBawah.current = true;
    const ok = await kirimPesan(t);
    if (!ok && teksKirim === isi) setIsi(t);
  };
  const tekanKolom = (e: KeyboardEventReact<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void kirim(); }
  };

  const siap = o.fase === "siap" || o.fase === "awal" || o.fase === "memuat";
  const adaPesanSaya = o.pesan.some((p) => p.oleh === "pengunjung");
  const stafAktif = o.status === "menunggu_staf" || o.status === "ditangani";
  const subjudul = o.fase === "disiapkan" ? T.disiapkan : o.fase === "mati" ? T.mati
    : o.status === "ditangani" ? T.terhubung(o.staf)
      : o.status === "menunggu_staf" ? T.menunggu
        : o.setelan?.staf_online ? T.online : `${T.offline}${o.setelan ? ` · ${o.setelan.jam_kerja}` : ""}`;
  const titikHidup = o.status === "ditangani" || (o.status !== "menunggu_staf" && !!o.setelan?.staf_online);
  const sisa = batas - isi.length;

  return (
    <>
      <div ref={dok} className={`dok-apung ${o.buka ? "is-obrolan-buka" : ""}`} data-amuba={amuba.tahap ?? undefined} data-amuba-pakai={amuba.pakai ? "" : undefined}>
        <LapisAmuba tahap={amuba.tahap} inti={amuba.inti} anak={amuba.anak} />
        <div id="dok-slot" className="dok-slot" />
        <button
          ref={peluncur}
          type="button"
          className="obrolan-peluncur"
          aria-label={o.belumDibaca ? `${T.buka} — ${T.belum(o.belumDibaca)}` : T.buka}
          aria-expanded={o.buka}
          aria-controls="panel-obrolan"
          onClick={() => (o.buka ? tutup() : void bukaObrolan(bahasa))}
        >
          <span className="obrolan-peluncur-ikon" aria-hidden>{o.buka ? <span className="obrolan-x">✕</span> : <IkonChat />}</span>
          {o.belumDibaca > 0 && !o.buka && <span className="penanda-angka tnum" aria-hidden>{o.belumDibaca > 9 ? "9+" : o.belumDibaca}</span>}
        </button>
      </div>

      {o.buka && (
        <div className="obrolan-lapis" data-lenis-prevent>
          {!lebar && <div className="obrolan-tirai" onClick={tutup} aria-hidden />}
          <div
            ref={panel}
            id="panel-obrolan"
            role="dialog"
            aria-modal="true"
            aria-labelledby="obrolan-judul"
            tabIndex={-1}
            className={`obrolan-panel ${siap ? "" : "is-ringkas"}`}
          >
            <header className="obrolan-kepala">
              <span className="obrolan-avatar" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/media/logo/iysa-mark-traced.svg" alt="" width={30} height={30} />
                <span className={`obrolan-titik ${titikHidup ? "is-hidup" : ""}`} />
              </span>
              <div className="min-w-0 flex-1">
                <p id="obrolan-judul" className="obrolan-nama">{o.setelan?.nama_asisten ?? T.judul}</p>
                <p className="obrolan-sub">{subjudul}</p>
              </div>
              {o.fase === "siap" && adaPesanSaya && (
                <button type="button" className="obrolan-ikon-tombol" onClick={() => void percakapanBaru()} title={T.baru} aria-label={T.baru}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
                </button>
              )}
              <button type="button" className="obrolan-ikon-tombol" onClick={tutup} aria-label={T.tutup}>✕</button>
            </header>

            {!siap ? (
              <div className="obrolan-kosong">
                <OrbitHias ukuran={300} durasi={100} className="obrolan-orbit" />
                <p className="font-serif text-[22px] leading-snug text-[var(--ink)]">{o.fase === "mati" ? T.mati : T.disiapkan}</p>
                <p className="mt-2 text-[14px] text-[var(--ink-muted)]">{o.fase === "mati" ? T.matiKet : T.disiapkanKet}</p>
                <a className="tombol tombol-kecil mt-5" href={`https://wa.me/${WA_KANTOR}`} target="_blank" rel="noopener noreferrer">
                  {T.wa}
                  <span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
                </a>
              </div>
            ) : (
              <>
                <div
                  className="obrolan-gulir"
                  data-lenis-prevent
                  onScroll={(e) => { const el = e.currentTarget; diBawah.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
                >
                  <ol ref={daftar} className="obrolan-daftar" aria-live="polite" aria-relevant="additions" aria-busy={o.fase === "memuat"}>
                    {o.setelan && (
                      <li className="obrolan-baris is-bot">
                        <div className="obrolan-gelembung"><div className="obrolan-isi"><TeksRingan teks={o.setelan.sapaan} /></div></div>
                      </li>
                    )}
                    {o.pesan.map((p) => <Gelembung key={`${p.sementara ? "s" : "p"}${p.id}`} p={p} en={en} T={T} />)}
                    {o.draf && (
                      <li className="obrolan-baris is-bot" aria-hidden>
                        <div className="obrolan-gelembung"><div className="obrolan-isi"><TeksRingan teks={o.draf} /><span className="obrolan-kursor" /></div></div>
                      </li>
                    )}
                    {o.mengetik && !o.draf && (
                      <li className="obrolan-baris is-bot">
                        <div className="obrolan-gelembung obrolan-mengetik" role="status">
                          <span className="sr-only">{T.judul} {T.mengetik}</span>
                          <i aria-hidden /><i aria-hidden /><i aria-hidden />
                        </div>
                      </li>
                    )}
                  </ol>
                  {o.fase === "memuat" && <p className="obrolan-memuat">{T.memuat}</p>}
                  {!adaPesanSaya && !!o.setelan?.chip.length && (
                    <div className="obrolan-chip-wadah" role="group" aria-label={en ? "Quick questions" : "Pertanyaan cepat"}>
                      {o.setelan.chip.map((c) => (
                        <button key={c} type="button" className="obrolan-chip" onClick={() => void kirim(c)}>{c}</button>
                      ))}
                    </div>
                  )}
                  {!stafAktif && adaPesanSaya && (
                    <div className="obrolan-ajak-staf">
                      <span>{T.stafKet}</span>
                      <button type="button" className="obrolan-staf" onClick={() => void mintaStaf()}><IkonStaf />{T.staf}</button>
                    </div>
                  )}
                </div>

                {o.galat && (
                  <p className="obrolan-galat" role="alert">
                    {o.galat}
                    <button type="button" onClick={bersihkanGalat} aria-label={T.tutup}>✕</button>
                  </p>
                )}

                <form className="obrolan-tulis" onSubmit={(e) => { e.preventDefault(); void kirim(); }}>
                  <div className="obrolan-kolom">
                    <textarea
                      ref={kolom}
                      value={isi}
                      rows={1}
                      maxLength={batas + 50}
                      onChange={(e) => setIsi(e.target.value)}
                      onKeyDown={tekanKolom}
                      placeholder={T.ketik}
                      aria-label={T.ketik}
                      aria-describedby="obrolan-catatan"
                    />
                    <button type="submit" className="obrolan-kirim" disabled={!isi.trim() || sisa < 0} aria-label={T.kirim}><IkonKirim /></button>
                  </div>
                  <p id="obrolan-catatan" className="obrolan-catatan">
                    {sisa < 120 ? <span className={sisa < 0 ? "is-lebih" : ""}>{T.batas(sisa)}</span> : <span>{T.aiKet}</span>}
                    {!stafAktif && !adaPesanSaya && (
                      <button type="button" className="obrolan-staf-kecil" onClick={() => void mintaStaf()}>{T.staf}</button>
                    )}
                    {o.status === "menunggu_staf" && <span className="obrolan-sudah">{T.stafSudah}</span>}
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
