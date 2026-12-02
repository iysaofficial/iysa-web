"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "next-intl";
import {
  DASBOR, bukaMasuk, info2fa, jalankanAksi, lupaSandi, masukSandi, tutupMasuk, urlMasukGoogle, usePermintaanMasuk, verifikasi2fa,
  type AksiTertunda, type Info2fa,
} from "@/lib/sesi";
import { Ikon, IkonGoogle } from "./akun-ikon";
import { useJebakFokus } from "./akun-popover";

/**
 * Modal masuk di situs resmi (2026-12-02) — pengguna tidak lagi dilempar ke
 * dasbor untuk login. Sesi yang terbit di sini sama dengan sesi dasbor
 * (lib/sesi.ts).
 *
 * Langkah: masuk (Google / email + sandi) → [2FA bila backend meminta
 * `tantangan`; akun yang wajib 2FA tapi belum memasang dipandu memasangnya]
 * → [kode cadangan, sekali tampil] → selesai, lalu aksi yang tertunda
 * (mis. "tambah ke keranjang") langsung dijalankan.
 */
export function MasukModal() {
  const en = useLocale() === "en";
  const minta = usePermintaanMasuk();
  if (!minta) return null;
  return createPortal(<Isi key={minta.n} en={en} alasan={minta.alasan} aksi={minta.aksi} pesanAwal={minta.pesan} />, document.body);
}

type Langkah = { jenis: "masuk" } | { jenis: "lupa" } | { jenis: "lupa-terkirim"; aktivasi: boolean } | { jenis: "2fa"; tantangan: string } | { jenis: "cadangan"; kode: string[] };

function Isi({ en, alasan, aksi, pesanAwal }: { en: boolean; alasan: string | null; aksi: AksiTertunda | null; pesanAwal: string | null }) {
  const T = teksMasuk(en);
  const kotak = useRef<HTMLDivElement>(null);
  const [langkah, setLangkah] = useState<Langkah>({ jenis: "masuk" });
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [sibuk, setSibuk] = useState<false | "sandi" | "google" | "lupa">(false);
  const [galat, setGalat] = useState<string | null>(pesanAwal ? pesanGalat(pesanAwal, null, undefined, en) : null);
  const emailRef = useRef<HTMLInputElement>(null);

  const tutup = () => {
    if (sibuk === "sandi") return;
    tutupMasuk();
  };
  useJebakFokus(kotak, true, tutup);

  useEffect(() => {
    const bilah = window.innerWidth - document.documentElement.clientWidth;
    const lamaO = document.body.style.overflow;
    const lamaP = document.body.style.paddingRight;
    document.body.style.overflow = "hidden";
    if (!lamaP) document.body.style.paddingRight = `${bilah}px`;
    const t = window.setTimeout(() => emailRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = lamaO;
      document.body.style.paddingRight = lamaP;
    };
  }, []);

  const selesai = () => {
    tutupMasuk();
    jalankanAksi(aksi);
  };

  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    if (sibuk) return;
    if (!email.trim() || !sandi) {
      setGalat(T.isiDulu);
      return;
    }
    setSibuk("sandi");
    setGalat(null);
    const h = await masukSandi(email, sandi);
    setSibuk(false);
    if (h.jenis === "berhasil") selesai();
    else if (h.jenis === "2fa") setLangkah({ jenis: "2fa", tantangan: h.tantangan });
    else setGalat(pesanGalat(h.kode, h.pesan, h.tunggu, en));
  };

  const google = () => {
    setSibuk("google");
    window.location.assign(urlMasukGoogle(aksi));
  };

  const kirimLupa = async (e: FormEvent) => {
    e.preventDefault();
    if (sibuk) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setGalat(T.emailSalah);
      return;
    }
    setSibuk("lupa");
    setGalat(null);
    const h = await lupaSandi(email);
    setSibuk(false);
    if (h.ok) setLangkah({ jenis: "lupa-terkirim", aktivasi: h.jenis === "aktivasi" });
    else setGalat(pesanGalat(h.kode, h.pesan, h.tunggu, en));
  };

  return (
    <div className="akun-lapis" role="dialog" aria-modal="true" aria-labelledby="masuk-judul" data-lenis-prevent>
      <div className="akun-tirai" onClick={tutup} aria-hidden />
      <div ref={kotak} className="akun-modal">
        <div className="akun-modal-sampul">
          <span aria-hidden className="akun-orbit akun-orbit-1" />
          <span aria-hidden className="akun-orbit akun-orbit-2" />
          <button type="button" className="akun-modal-tutup" aria-label={T.tutup} onClick={tutup}>
            <Ikon nama="silang" className="h-4 w-4" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo/iysa-white-logo.webp" alt="IYSA" className="h-8 w-auto" />
          <p id="masuk-judul" className="mt-3 font-serif text-[24px] leading-tight text-white">
            {langkah.jenis === "2fa" ? T.judul2fa : langkah.jenis === "lupa" || langkah.jenis === "lupa-terkirim" ? T.judulLupa : langkah.jenis === "cadangan" ? T.judulCadangan : T.judul}
          </p>
          <p className="mt-1 text-[13px] leading-snug text-white/80">{langkah.jenis === "masuk" ? T.sub : langkah.jenis === "2fa" ? T.sub2fa : langkah.jenis === "cadangan" ? T.subCadangan : T.subLupa}</p>
          {alasan && langkah.jenis === "masuk" && (
            <p className="akun-alasan">
              <Ikon nama="gembok" className="h-3.5 w-3.5" />
              {alasan}
            </p>
          )}
        </div>

        <div className="akun-modal-isi">
          {langkah.jenis === "masuk" && (
            <>
              <button type="button" className="akun-tombol-google" onClick={google} disabled={!!sibuk}>
                {sibuk === "google" ? <span className="akun-putar" aria-hidden /> : <IkonGoogle />}
                {T.google}
              </button>
              <div className="akun-pemisah"><span>{T.atau}</span></div>
              <form onSubmit={kirim} noValidate className="flex flex-col gap-3">
                <Isian label={T.email} ikon="surel">
                  <input ref={emailRef} type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
                </Isian>
                <Isian
                  label={T.sandi}
                  ikon="gembok"
                  kananLabel={
                    <button type="button" className="akun-tautan" onClick={() => { setGalat(null); setLangkah({ jenis: "lupa" }); }}>
                      {T.lupa}
                    </button>
                  }
                  kanan={
                    <button type="button" className="akun-mata" aria-label={lihat ? T.sembunyi : T.tampil} aria-pressed={lihat} onClick={() => setLihat((v) => !v)}>
                      <Ikon nama={lihat ? "mata-tutup" : "mata"} className="h-[18px] w-[18px]" />
                    </button>
                  }
                >
                  <input type={lihat ? "text" : "password"} autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="••••••••" required />
                </Isian>
                {galat && <Galat teks={galat} />}
                <button type="submit" className="tombol mt-1 w-full justify-between" disabled={!!sibuk} aria-busy={sibuk === "sandi"}>
                  {sibuk === "sandi" ? T.memproses : T.masuk}
                  <span aria-hidden className="elektron">{sibuk === "sandi" ? <span className="akun-putar akun-putar-kecil" /> : <span>→</span>}</span>
                </button>
              </form>
              <p className="mt-4 text-center text-[13px] text-[var(--ink-muted)]">
                {T.belum}{" "}
                <a href={`${DASBOR}/register`} target="_blank" rel="noopener" className="font-bold text-[var(--teal)] underline-offset-2 hover:underline">{T.daftar}</a>
              </p>
              <p className="mt-2 text-center text-[11.5px] leading-snug text-[var(--ink-faint)]">{T.satuSesi}</p>
            </>
          )}

          {langkah.jenis === "lupa" && (
            <form onSubmit={kirimLupa} noValidate className="flex flex-col gap-3">
              <p className="text-[13.5px] leading-relaxed text-[var(--ink-muted)]">{T.lupaKet}</p>
              <Isian label={T.email} ikon="surel">
                <input type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoFocus />
              </Isian>
              {galat && <Galat teks={galat} />}
              <button type="submit" className="tombol w-full justify-between" disabled={!!sibuk}>
                {sibuk === "lupa" ? T.memproses : T.kirimTautan}
                <span aria-hidden className="elektron"><span>→</span></span>
              </button>
              <button type="button" className="akun-kembali" onClick={() => { setGalat(null); setLangkah({ jenis: "masuk" }); }}>
                <Ikon nama="kiri" className="h-4 w-4" /> {T.kembaliMasuk}
              </button>
            </form>
          )}

          {langkah.jenis === "lupa-terkirim" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="akun-lencana-ok"><Ikon nama="surel" className="h-6 w-6" /></span>
              <p className="font-serif text-[19px] text-[var(--ink)]">{T.cekSurel}</p>
              <p className="text-[13.5px] leading-relaxed text-[var(--ink-muted)]">{langkah.aktivasi ? T.terkirimAktivasi : T.terkirim}</p>
              <button type="button" className="tombol tombol-garis mt-1 w-full justify-between" onClick={() => { setSandi(""); setLangkah({ jenis: "masuk" }); }}>
                {T.kembaliMasuk}<span aria-hidden className="elektron"><span>→</span></span>
              </button>
            </div>
          )}

          {langkah.jenis === "2fa" && (
            <LangkahDuaFaktor
              en={en}
              tantangan={langkah.tantangan}
              onBatal={() => setLangkah({ jenis: "masuk" })}
              onBerhasil={(cadangan) => (cadangan?.length ? setLangkah({ jenis: "cadangan", kode: cadangan }) : selesai())}
            />
          )}

          {langkah.jenis === "cadangan" && <KodeCadangan en={en} kode={langkah.kode} onSelesai={selesai} />}
        </div>
      </div>
    </div>
  );
}

function Isian({ label, ikon, kanan, kananLabel, children }: { label: string; ikon: "surel" | "gembok" | "perisai"; kanan?: ReactNode; kananLabel?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between">
        <span className="text-[12.5px] font-bold text-[var(--ink)]">{label}</span>
        {kananLabel}
      </span>
      <span className="akun-isian">
        <Ikon nama={ikon} className="h-[17px] w-[17px] shrink-0 text-[var(--ink-faint)]" />
        {children}
        {kanan}
      </span>
    </label>
  );
}

function Galat({ teks }: { teks: string }) {
  return (
    <p role="alert" className="akun-galat">
      <Ikon nama="awas" className="mt-px h-4 w-4 shrink-0" />
      <span>{teks}</span>
    </p>
  );
}

/**
 * Langkah kode 2FA — juga dipakai halaman /auth/google/callback (tanpa
 * penyedia next-intl, jadi bahasa dioper lewat `en`).
 */
export function LangkahDuaFaktor({ en, tantangan, onBerhasil, onBatal }: { en: boolean; tantangan: string; onBerhasil: (cadangan?: string[]) => void; onBatal: () => void }) {
  const T = teksMasuk(en);
  const [info, setInfo] = useState<Info2fa | null>(null);
  const [kode, setKode] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const isian = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let hidup = true;
    info2fa(tantangan).then((x) => {
      if (!hidup) return;
      if ("galat" in x) {
        setGalat(pesanGalat(x.galat, x.pesan, undefined, en));
        setInfo({ perlu_pasang: false });
      } else setInfo(x);
      window.setTimeout(() => isian.current?.focus({ preventScroll: true }), 40);
    });
    return () => {
      hidup = false;
    };
  }, [tantangan, en]);

  const kirim = async (nilai = kode) => {
    if (sibuk || nilai.trim().length < 6) return;
    setSibuk(true);
    setGalat(null);
    const h = await verifikasi2fa(tantangan, nilai);
    setSibuk(false);
    if (h.jenis === "berhasil") onBerhasil(h.cadangan);
    else {
      setGalat(pesanGalat(h.kode, h.pesan, h.tunggu, en));
      setKode("");
      isian.current?.focus();
    }
  };

  if (!info) {
    return (
      <div className="grid place-items-center py-8">
        <span className="akun-putar" aria-label={T.memuat} />
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void kirim();
      }}
    >
      {info.perlu_pasang && info.rahasia ? (
        <div className="akun-pasang">
          <p className="text-[13px] leading-relaxed text-[var(--ink-muted)]">{T.pasangKet}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <code className="akun-rahasia">{info.rahasia.replace(/(.{4})/g, "$1 ").trim()}</code>
            <button
              type="button"
              className="akun-ikon-tombol"
              aria-label={T.salin}
              onClick={() => void navigator.clipboard?.writeText(info.rahasia!).then(() => setTersalin(true))}
            >
              <Ikon nama={tersalin ? "centang" : "salin"} className="h-4 w-4" />
            </button>
          </div>
          {info.otpauth && (
            <a href={info.otpauth} className="mt-2 inline-flex text-[12.5px] font-bold text-[var(--teal)] underline underline-offset-2">
              {T.bukaAutentikator}
            </a>
          )}
        </div>
      ) : (
        <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
          <Ikon nama="perisai" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--teal)]" />
          {T.kodeKet}
        </p>
      )}
      <label className="block">
        <span className="mb-1.5 block text-[12.5px] font-bold text-[var(--ink)]">{T.kode}</span>
        <input
          ref={isian}
          className="akun-kode tnum"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={12}
          value={kode}
          placeholder="000000"
          aria-invalid={!!galat}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9A-Za-z-]/g, "");
            setKode(v);
            if (/^\d{6}$/.test(v)) void kirim(v);
          }}
        />
      </label>
      {galat && <Galat teks={galat} />}
      <button type="submit" className="tombol w-full justify-between" disabled={sibuk || kode.trim().length < 6}>
        {sibuk ? T.memproses : T.verifikasi}
        <span aria-hidden className="elektron"><span>→</span></span>
      </button>
      <button type="button" className="akun-kembali" onClick={onBatal}>
        <Ikon nama="kiri" className="h-4 w-4" /> {T.kembaliMasuk}
      </button>
    </form>
  );
}

export function KodeCadangan({ en, kode, onSelesai }: { en: boolean; kode: string[]; onSelesai: () => void }) {
  const T = teksMasuk(en);
  const [tersalin, setTersalin] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="akun-cadangan tnum">{kode.map((k) => <span key={k}>{k}</span>)}</div>
      <button type="button" className="tombol tombol-garis tombol-kecil self-start" onClick={() => void navigator.clipboard?.writeText(kode.join("\n")).then(() => setTersalin(true))}>
        <Ikon nama={tersalin ? "centang" : "salin"} className="h-4 w-4" /> {tersalin ? T.tersalin : T.salinSemua}
      </button>
      <button type="button" className="tombol w-full justify-between" onClick={onSelesai}>
        {T.sudahSimpan}<span aria-hidden className="elektron"><span>→</span></span>
      </button>
    </div>
  );
}

export function pesanGalat(kode: string, pesan: string | null, tunggu: number | undefined, en: boolean): string {
  const T = teksMasuk(en);
  switch (kode) {
    case "salah": return T.gSalah;
    case "format": return T.gFormat;
    case "jaringan": return T.gJaringan;
    case "terlalu_banyak":
      return tunggu ? T.gBanyakDetik(tunggu) : en ? T.gBanyak : pesan ?? T.gBanyak;
    case "account.not_activated": return en ? T.gBelumAktif : pesan ?? T.gBelumAktif;
    case "account.blocked": return T.gBlokir;
    case "auth.2fa_invalid": return T.g2fa;
    case "auth.2fa_locked": return en ? T.gKunci : pesan ?? T.gKunci;
    case "google_gagal": return T.gGoogle;
    default: return en || !pesan ? T.gServer : pesan;
  }
}

export function teksMasuk(en: boolean) {
  return en
    ? {
        judul: "Sign in to IYSA", sub: "One account for this site, the dashboard and the merch store.", tutup: "Close",
        google: "Continue with Google", atau: "or with email", email: "Email", sandi: "Password", lupa: "Forgot password?",
        tampil: "Show password", sembunyi: "Hide password", masuk: "Sign in", memproses: "Please wait…", memuat: "Loading…",
        belum: "No account yet?", daftar: "Register", satuSesi: "Signing in here also signs you in to dashboard.iysa.or.id.",
        isiDulu: "Enter your email and password.", emailSalah: "Enter a valid email address.",
        judulLupa: "Reset your password", subLupa: "We'll email you a link to set a new password.",
        lupaKet: "Enter the email you use for your IYSA account.", kirimTautan: "Send reset link", kembaliMasuk: "Back to sign in",
        cekSurel: "Check your inbox", terkirim: "If the email is registered, a reset link is on its way. It may take a minute — check the spam folder too.",
        terkirimAktivasi: "This account hasn't been activated yet, so we sent an activation link instead. Open it to create your password.",
        judul2fa: "Two-step verification", sub2fa: "One more step to keep your account safe.",
        kodeKet: "Enter the 6-digit code from your authenticator app, or one of your backup codes.", kode: "Verification code", verifikasi: "Verify",
        pasangKet: "Your account requires two-step verification. Add this key to an authenticator app (Google Authenticator, Authy, 1Password…), then enter the 6-digit code it shows.",
        bukaAutentikator: "Open in authenticator app", salin: "Copy key",
        judulCadangan: "Save your backup codes", subCadangan: "Each code works once if you lose your phone. They won't be shown again.",
        salinSemua: "Copy all", tersalin: "Copied", sudahSimpan: "I've saved them — continue",
        gSalah: "Incorrect email or password.", gFormat: "Check the email format.", gJaringan: "Can't reach the server. Check your connection and try again.",
        gBanyak: "Too many attempts. Please wait a moment and try again.", gBanyakDetik: (n: number) => `Too many attempts. Try again in ${n > 90 ? `${Math.ceil(n / 60)} minutes` : `${n} seconds`}.`,
        gBelumAktif: "This account hasn't been activated yet. We've emailed you an activation link — or continue with Google using the same email.",
        gBlokir: "This account is blocked. Please contact the IYSA committee.", g2fa: "Wrong code. Check your phone's clock and try the latest code.",
        gKunci: "Too many wrong codes. Try again in a few minutes.", gGoogle: "Google sign-in failed or was cancelled. Please try again.",
        gServer: "Something went wrong on our side. Please try again shortly.",
      }
    : {
        judul: "Masuk ke akun IYSA", sub: "Satu akun untuk situs ini, dasbor, dan toko merch.", tutup: "Tutup",
        google: "Masuk dengan Google", atau: "atau dengan email", email: "Email", sandi: "Kata sandi", lupa: "Lupa sandi?",
        tampil: "Tampilkan sandi", sembunyi: "Sembunyikan sandi", masuk: "Masuk", memproses: "Sebentar…", memuat: "Memuat…",
        belum: "Belum punya akun?", daftar: "Daftar", satuSesi: "Masuk di sini sekaligus masuk ke dashboard.iysa.or.id.",
        isiDulu: "Isi email dan kata sandi.", emailSalah: "Masukkan alamat email yang benar.",
        judulLupa: "Atur ulang kata sandi", subLupa: "Kami kirim tautan untuk membuat sandi baru.",
        lupaKet: "Masukkan email akun IYSA Anda.", kirimTautan: "Kirim tautan", kembaliMasuk: "Kembali ke masuk",
        cekSurel: "Cek kotak masuk", terkirim: "Jika email terdaftar, tautan atur ulang sedang dikirim. Bisa butuh semenit — cek juga folder spam.",
        terkirimAktivasi: "Akun ini belum diaktifkan, jadi kami kirim tautan aktivasi. Buka tautannya untuk membuat kata sandi.",
        judul2fa: "Verifikasi dua langkah", sub2fa: "Satu langkah lagi supaya akun tetap aman.",
        kodeKet: "Masukkan 6 angka dari aplikasi autentikator, atau salah satu kode cadangan.", kode: "Kode verifikasi", verifikasi: "Verifikasi",
        pasangKet: "Akun ini wajib verifikasi dua langkah. Tambahkan kunci ini ke aplikasi autentikator (Google Authenticator, Authy, 1Password…), lalu masukkan 6 angka yang muncul.",
        bukaAutentikator: "Buka di aplikasi autentikator", salin: "Salin kunci",
        judulCadangan: "Simpan kode cadangan", subCadangan: "Tiap kode berlaku sekali bila HP hilang. Kode ini tidak ditampilkan lagi.",
        salinSemua: "Salin semua", tersalin: "Tersalin", sudahSimpan: "Sudah saya simpan — lanjut",
        gSalah: "Email atau kata sandi salah.", gFormat: "Periksa lagi format email.", gJaringan: "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.",
        gBanyak: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.", gBanyakDetik: (n: number) => `Terlalu banyak percobaan. Coba lagi ${n > 90 ? `${Math.ceil(n / 60)} menit` : `${n} detik`} lagi.`,
        gBelumAktif: "Akun ini belum diaktifkan. Tautan aktivasi sudah kami kirim ke email Anda — atau masuk dengan Google memakai email yang sama.",
        gBlokir: "Akun ini diblokir. Hubungi panitia IYSA.", g2fa: "Kode salah. Periksa jam HP lalu coba kode terbaru.",
        gKunci: "Terlalu banyak kode salah. Coba lagi beberapa menit lagi.", gGoogle: "Masuk dengan Google gagal atau dibatalkan. Coba lagi.",
        gServer: "Server sedang bermasalah. Coba lagi sebentar lagi.",
      };
}

/** Pintasan untuk tombol "Masuk" di navbar. */
export const bukaMasukBiasa = () => bukaMasuk(null, null);
