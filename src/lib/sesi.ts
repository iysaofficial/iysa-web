"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Sesi akun IYSA di situs resmi (2026-12-02).
 *
 * ── Satu sesi dengan dasbor ─────────────────────────────────────────────
 *
 * Situs ini klien dasbor: login, refresh, dan semua panggilan API langsung ke
 * `https://dashboard.iysa.or.id/api/...`. Kuki refresh (`refresh_token`,
 * HttpOnly, berputar sekali-pakai) hidup di host dasbor, jadi sekali masuk di
 * sini, dasbor ikut masuk — dan sebaliknya. Tombol "Dashboard" langsung jalan.
 *
 * ── Aturan yang dipinjam dari dashboard/src/lib/api.ts ──────────────────
 *
 * - Token akses (umur pendek) hanya di memori + sessionStorage tab ini.
 * - Penyegaran lewat SATU janji bersama (`segarkan`): token refresh sekali
 *   pakai — dua penyegaran serentak membuat yang kalah dijawab 401 dan
 *   pengguna terlempar keluar padahal sesinya sehat.
 * - Yang boleh mengeluarkan pengguna HANYA 401 tegas dari /refresh. Jaringan
 *   putus, 502, Cloudflare tersendat → sesi dipertahankan.
 * - Setiap permintaan membawa `X-Organization-Slug: iysa`.
 *
 * ── Kenapa jarang memutar ───────────────────────────────────────────────
 *
 * Tab dasbor yang terbuka menyimpan token refresh-nya sendiri di
 * localStorage-nya. Setiap putaran dari situs ini membuat salinan itu usang
 * (masa tenggang backend menolong hanya sebentar). Karena itu status awal
 * dibaca dari `GET /api/auth/status` — HANYA-BACA, tidak memutar — dan token
 * baru diminta ketika memang ada panggilan yang butuh (checkout, /me).
 *
 * ── Peramban yang memblokir kuki pihak ketiga ───────────────────────────
 *
 * Di iysa.or.id kuki dasbor satu situs (same-site) dan selalu terkirim. Di
 * pratinjau (vercel.app, localhost) Safari memblokirnya. Untuk itu token
 * refresh dari jawaban login disimpan juga di sessionStorage tab ini dan
 * dikirim di badan permintaan HANYA bila kukinya tidak ada (401 "No refresh
 * token provided"). Kalau kuki ada, kuki yang dipakai: tab dasbor mungkin
 * baru memutarnya, dan salinan di tab ini sudah usang.
 */
export const DASBOR = "https://dashboard.iysa.or.id";
const API = `${DASBOR}/api`;
const ORG = "iysa";

export type Notif = { id: string; judul: string; isi: string | null; url: string | null; dibaca: boolean; dibuat: string };
export type RingkasanNotif = { belum_dibaca: number; terbaru: Notif[] };
export type Pengguna = { id: string; nama: string; email: string | null; avatar: string | null };
export type KeadaanSesi = {
  status: "memuat" | "keluar" | "masuk";
  nama: string | null;
  /** Foto profil akun (avatar navbar, 2026-12-02) — dari /auth/status atau /me. */
  avatar: string | null;
  pengguna: Pengguna | null;
  notifikasi: RingkasanNotif | null;
};

const K_AKSES = "iysa-sesi:akses";
const K_SEGAR = "iysa-sesi:segar";
const K_NAMA = "iysa-sesi:nama";
const K_AVATAR = "iysa-sesi:avatar";
const K_AKSI = "iysa-sesi:aksi";
const K_KEMBALI = "iysa-sesi:kembali";
const K_PESAN = "iysa-sesi:pesan";
const UMUR_KEMBALI_MS = 30 * 60_000;

const AWAL: KeadaanSesi = { status: "memuat", nama: null, avatar: null, pengguna: null, notifikasi: null };
let keadaan: KeadaanSesi = AWAL;
const pendengar = new Set<() => void>();
const umumkan = () => pendengar.forEach((f) => f());

function setel(baru: Partial<KeadaanSesi>) {
  const lama = keadaan.status;
  keadaan = { ...keadaan, ...baru };
  umumkan();
  if (keadaan.status === "masuk" && lama !== "masuk") cobaAksiTersimpan();
}

/* ── Penyimpanan kecil (selalu dibungkus try: mode privat) ─────────────── */
const ss = {
  baca: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  tulis: (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* abaikan */ } },
};

let akses: string | null = null;

function kedaluwarsa(token: string): boolean {
  try {
    const muatan = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof muatan.exp === "number" && muatan.exp * 1000 - 20_000 <= Date.now();
  } catch {
    return true;
  }
}

function bacaAkses(): string | null {
  if (akses && !kedaluwarsa(akses)) return akses;
  const t = ss.baca(K_AKSES);
  if (t && !kedaluwarsa(t)) return (akses = t);
  return null;
}

/** Token akses yang masih berlaku di tab ini, TANPA memutar/menyegarkan — untuk
 *  panggilan opsional (live chat menautkan percakapan ke akun bila ada). */
export function tokenAksesKini(): string | null {
  return bacaAkses();
}

export function simpanToken(token: string, segar?: string | null) {
  akses = token;
  ss.tulis(K_AKSES, token);
  if (segar) ss.tulis(K_SEGAR, segar);
}

function hapusToken() {
  akses = null;
  ss.tulis(K_AKSES, null);
  ss.tulis(K_SEGAR, null);
  ss.tulis(K_NAMA, null);
  ss.tulis(K_AVATAR, null);
}

const tunda = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ── Status awal ─────────────────────────────────────────────────────── */
function rapikanNotif(v: unknown): RingkasanNotif | null {
  const n = v as RingkasanNotif | null | undefined;
  return n && typeof n.belum_dibaca === "number" && Array.isArray(n.terbaru) ? n : null;
}

/** URL foto dari API: relatif (/media/…) → dilengkapi host dasbor. */
const urlFoto = (v: unknown): string | null =>
  typeof v === "string" && v ? (v.startsWith("/") ? `${DASBOR}${v}` : v) : null;

async function bacaStatus(): Promise<{ masuk: boolean; nama: string | null; avatar: string | null; notifikasi: RingkasanNotif | null } | null> {
  try {
    const r = await fetch(`${API}/auth/status`, { credentials: "include", cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    const avatar = urlFoto(j?.data?.avatar);
    if (j?.data?.masuk) ss.tulis(K_AVATAR, avatar);
    return { masuk: !!j?.data?.masuk, nama: (j?.data?.nama as string | null) ?? null, avatar, notifikasi: rapikanNotif(j?.data?.notifikasi) };
  } catch {
    return null;
  }
}

let sudahMulai = false;
async function muatAwal() {
  if (sudahMulai) return;
  sudahMulai = true;
  const pesan = ss.baca(K_PESAN);
  if (pesan) {
    ss.tulis(K_PESAN, null);
    bukaMasuk(null, null, pesan);
  }
  const s = await bacaStatus();
  if (s?.masuk) {
    setel({ status: "masuk", nama: s.nama, avatar: s.avatar, notifikasi: s.notifikasi });
    return;
  }
  /* Kuki tak terbaca dari sini (diblokir peramban) tapi tab ini memegang sesi. */
  if (bacaAkses()) {
    setel({ status: "masuk", nama: ss.baca(K_NAMA), avatar: ss.baca(K_AVATAR) });
    return;
  }
  if (ss.baca(K_SEGAR)) {
    const h = await segarkan();
    if (h.token) {
      setel({ status: "masuk", nama: ss.baca(K_NAMA), avatar: ss.baca(K_AVATAR) });
      return;
    }
  }
  setel({ status: "keluar" });
}

/** Baca ulang ringkasan (nama, notifikasi) tanpa memutar token. */
export async function perbaruiStatus() {
  const s = await bacaStatus();
  if (s?.masuk) setel({ nama: s.nama ?? keadaan.nama, avatar: s.avatar ?? keadaan.avatar, notifikasi: s.notifikasi });
}

function langgan(cb: () => void) {
  pendengar.add(cb);
  void muatAwal();
  return () => pendengar.delete(cb);
}

export function useSesi(): KeadaanSesi {
  return useSyncExternalStore(langgan, () => keadaan, () => AWAL);
}

export const namaDepan = (nama: string | null | undefined) => nama?.trim().split(/\s+/)[0] ?? null;
export const inisial = (nama: string | null | undefined) => (nama?.trim()[0] ?? "?").toUpperCase();

/* ── Penyegaran: satu janji untuk semua pemanggil ────────────────────── */
export type HasilSegar = { token: string | null; definitif: boolean; alasan?: string };
let janjiSegar: Promise<HasilSegar> | null = null;

async function denganKunci<T>(kerja: () => Promise<T>): Promise<T> {
  const locks = (navigator as Navigator & { locks?: { request: (n: string, f: () => Promise<T>) => Promise<T> } }).locks;
  return locks ? locks.request("iysa-web-segar", kerja) : kerja();
}

async function kirimSegar(badan: string | null): Promise<Response | null> {
  try {
    return await fetch(`${API}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-Organization-Slug": ORG },
      ...(badan ? { body: JSON.stringify({ refresh_token: badan }) } : {}),
    });
  } catch {
    return null; // jaringan — belum tentu sesinya yang habis
  }
}

/**
 * `paksaBadan`: hanya sesudah login Google. Kuki di host dasbor bisa saja
 * milik sesi LAMA (akun lain); badan didahulukan backend, dan jawabannya
 * sekaligus memasang kuki sesi baru di host dasbor → dasbor ikut masuk.
 */
export function segarkan(opsi: { paksaBadan?: boolean } = {}): Promise<HasilSegar> {
  if (janjiSegar) return janjiSegar;
  const janji = denganKunci(async (): Promise<HasilSegar> => {
    const tokenAwal = akses;
    for (let coba = 0; ; coba++) {
      /* Tab lain di situs ini tidak berbagi sessionStorage, tapi pemanggil lain di tab ini bisa. */
      if (akses && akses !== tokenAwal && !kedaluwarsa(akses)) return { token: akses, definitif: false };
      const cadangan = ss.baca(K_SEGAR);
      let res = await kirimSegar(opsi.paksaBadan ? cadangan : null);
      if (res?.status === 401 && cadangan && !opsi.paksaBadan) {
        const j = await res.clone().json().catch(() => ({}));
        if (/no refresh token/i.test(String(j?.message ?? ""))) res = await kirimSegar(cadangan);
      }
      if (res?.ok) {
        const j = await res.json().catch(() => null);
        const token = j?.data?.token as string | undefined;
        if (token) {
          simpanToken(token, j.data.refresh_token ?? null);
          return { token, definitif: false };
        }
      }
      if (res && (res.status === 401 || res.status === 403)) {
        const j = await res.json().catch(() => ({}));
        return { token: null, definitif: true, alasan: j?.code };
      }
      if (coba >= 2) return { token: null, definitif: false };
      await tunda([400, 1200][coba]);
    }
  }).then((h) => {
    if (h.definitif) {
      hapusToken();
      setel({ status: "keluar", nama: null, avatar: null, pengguna: null, notifikasi: null });
    }
    return h;
  });
  janjiSegar = janji;
  void janji.finally(() => {
    if (janjiSegar === janji) janjiSegar = null;
  });
  return janji;
}

/* ── Panggilan API ───────────────────────────────────────────────────── */
export type Jawaban<T> = {
  ok: boolean;
  /** 0 = jaringan putus / diblokir. */
  status: number;
  data: T | null;
  pesan: string | null;
  kode: string | null;
  /** `data` pada jawaban galat (mis. `order_id` saat Snap gagal). */
  dataGalat: Record<string, unknown> | null;
  /** Badan bukan JSON — mis. "Cannot GET" dari backend yang belum memasang rutenya. */
  bukanJson: boolean;
  tunggu?: number;
  /** Rincian galat validasi (`errors[].message`). */
  rincian?: string[];
};

async function urai<T>(r: Response): Promise<Jawaban<T>> {
  const teks = await r.text().catch(() => "");
  let j: Record<string, unknown> | null = null;
  try { j = teks ? JSON.parse(teks) : null; } catch { j = null; }
  const tunggu = Number(j?.retry_after ?? r.headers.get("retry-after"));
  return {
    ok: r.ok,
    status: r.status,
    data: r.ok ? ((j?.data as T) ?? null) : null,
    pesan: (j?.message as string) ?? null,
    kode: (j?.code as string) ?? null,
    dataGalat: !r.ok && j?.data && typeof j.data === "object" ? (j.data as Record<string, unknown>) : null,
    bukanJson: !!teks && j === null,
    tunggu: Number.isFinite(tunggu) && tunggu > 0 ? tunggu : undefined,
    rincian: Array.isArray(j?.errors) ? (j.errors as { message?: string }[]).map((e) => e?.message ?? "").filter(Boolean) : undefined,
  };
}

const JARINGAN: Jawaban<never> = { ok: false, status: 0, data: null, pesan: null, kode: "jaringan", dataGalat: null, bukanJson: false };

/** Panggil API dasbor dengan token akses; 401 → satu kali segarkan lalu ulang. */
export async function panggilApi<T>(jalur: string, opsi: { metode?: string; badan?: unknown } = {}): Promise<Jawaban<T>> {
  let token = bacaAkses();
  if (!token && keadaan.status !== "keluar") token = (await segarkan()).token;
  if (!token) return { ...JARINGAN, status: 401, kode: "perlu_masuk" };

  const kirim = async (t: string) => {
    try {
      return await fetch(`${API}${jalur}`, {
        method: opsi.metode ?? "GET",
        headers: {
          Authorization: `Bearer ${t}`,
          "X-Organization-Slug": ORG,
          ...(opsi.badan !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        ...(opsi.badan !== undefined ? { body: JSON.stringify(opsi.badan) } : {}),
        cache: "no-store",
      });
    } catch {
      return null;
    }
  };

  let r = await kirim(token);
  if (r?.status === 401) {
    const h = await segarkan();
    if (h.token) r = await kirim(h.token);
    else if (h.definitif) return { ...JARINGAN, status: 401, kode: "perlu_masuk" };
  }
  return r ? urai<T>(r) : JARINGAN;
}

/** Profil singkat dari /api/auth/me — untuk isian penerima checkout. */
export async function muatPengguna(): Promise<Pengguna | null> {
  if (keadaan.pengguna) return keadaan.pengguna;
  const j = await panggilApi<{ user: { id: string; full_name: string; email: string | null; avatar_url: string | null } }>("/auth/me");
  const u = j.data?.user;
  if (!u) return null;
  const p: Pengguna = { id: u.id, nama: u.full_name, email: u.email, avatar: urlFoto(u.avatar_url) };
  ss.tulis(K_NAMA, u.full_name);
  setel({ pengguna: p, nama: keadaan.nama ?? u.full_name, avatar: keadaan.avatar ?? urlFoto(u.avatar_url) });
  return p;
}

/* ── Masuk ───────────────────────────────────────────────────────────── */
type DataSesi = { token: string; refresh_token?: string; user?: { id: string; full_name: string; email: string | null; avatar_url: string | null } };

export type HasilMasuk =
  | { jenis: "berhasil" }
  | { jenis: "2fa"; tantangan: string }
  | { jenis: "galat"; kode: string; pesan: string | null; tunggu?: number };

async function kirimAuth(jalur: string, badan: unknown): Promise<Jawaban<Record<string, unknown>>> {
  try {
    const r = await fetch(`${API}/auth${jalur}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-Organization-Slug": ORG },
      body: JSON.stringify(badan),
    });
    return urai(r);
  } catch {
    return JARINGAN;
  }
}

function kodeGalat(j: Jawaban<unknown>): string {
  if (j.status === 0) return "jaringan";
  if (j.status === 429) return j.kode === "auth.2fa_locked" ? "auth.2fa_locked" : "terlalu_banyak";
  if (j.kode && j.kode !== "invalid_credentials") return j.kode;
  if (j.status === 401) return "salah";
  if (j.status === 400) return "format";
  return "server";
}

/** Terima sesi dari jawaban login / 2FA / Google. */
export function terimaSesi(d: DataSesi) {
  simpanToken(d.token, d.refresh_token ?? null);
  const u = d.user;
  if (u) ss.tulis(K_NAMA, u.full_name);
  setel({
    status: "masuk",
    nama: u?.full_name ?? keadaan.nama,
    pengguna: u ? { id: u.id, nama: u.full_name, email: u.email, avatar: urlFoto(u.avatar_url) } : keadaan.pengguna,
  });
  void perbaruiStatus();
}

export async function masukSandi(email: string, sandi: string): Promise<HasilMasuk> {
  const j = await kirimAuth("/login", { email: email.trim(), password: sandi });
  if (j.ok && j.data) {
    if (typeof j.data.tantangan === "string") return { jenis: "2fa", tantangan: j.data.tantangan };
    terimaSesi(j.data as unknown as DataSesi);
    return { jenis: "berhasil" };
  }
  return { jenis: "galat", kode: kodeGalat(j), pesan: j.pesan, tunggu: j.tunggu };
}

export type Info2fa = { perlu_pasang: boolean; rahasia?: string; otpauth?: string };
export async function info2fa(tantangan: string): Promise<Info2fa | { galat: string; pesan: string | null }> {
  const j = await kirimAuth("/2fa/info", { tantangan });
  return j.ok && j.data ? (j.data as unknown as Info2fa) : { galat: kodeGalat(j), pesan: j.pesan };
}

export async function verifikasi2fa(tantangan: string, kode: string): Promise<{ jenis: "berhasil"; cadangan?: string[] } | { jenis: "galat"; kode: string; pesan: string | null; tunggu?: number }> {
  const j = await kirimAuth("/2fa/verifikasi", { tantangan, kode: kode.trim() });
  if (j.ok && j.data) {
    terimaSesi(j.data as unknown as DataSesi);
    const c = j.data.kode_cadangan;
    return { jenis: "berhasil", cadangan: Array.isArray(c) ? (c as string[]) : undefined };
  }
  return { jenis: "galat", kode: j.kode === "auth.2fa_invalid" ? "auth.2fa_invalid" : kodeGalat(j), pesan: j.pesan, tunggu: j.tunggu };
}

export async function lupaSandi(email: string): Promise<{ ok: true; jenis: string | null } | { ok: false; kode: string; pesan: string | null; tunggu?: number }> {
  const j = await kirimAuth("/forgot-password", { email: email.trim() });
  if (j.ok) return { ok: true, jenis: ((j.data as { jenis?: string } | null)?.jenis as string) ?? null };
  return { ok: false, kode: kodeGalat(j), pesan: j.pesan, tunggu: j.tunggu };
}

/* ── Tujuan kembali (login Google meninggalkan situs) ────────────────── */
export const jalurAman = (v: unknown): v is string =>
  typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") && !v.startsWith("/auth/");

export function urlMasukGoogle(aksi: AksiTertunda | null): string {
  try {
    const jalur = location.pathname + location.search + location.hash;
    localStorage.setItem(K_KEMBALI, JSON.stringify({ jalur: jalurAman(jalur) ? jalur : "/", aksi, pada: Date.now() }));
  } catch { /* mode privat: kembali ke beranda */ }
  /* Origin disandikan (`o.`+base64url): `?asal=http://…` mentah diblokir
     "Block Common Exploits" nginx di depan API (403) — localhost tak bisa uji. */
  const sandi = btoa(location.origin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${API}/auth/google?asal=o.${sandi}`;
}

/** Dipakai halaman /auth/google/callback: ambil sekali, lalu hapus. */
export function ambilKembali(): { jalur: string | null; aksi: AksiTertunda | null } {
  try {
    const v = localStorage.getItem(K_KEMBALI);
    localStorage.removeItem(K_KEMBALI);
    if (!v) return { jalur: null, aksi: null };
    const x = JSON.parse(v) as { jalur?: unknown; aksi?: AksiTertunda | null; pada?: number };
    if (typeof x.pada !== "number" || Date.now() - x.pada > UMUR_KEMBALI_MS) return { jalur: null, aksi: null };
    return { jalur: jalurAman(x.jalur) ? x.jalur : null, aksi: x.aksi ?? null };
  } catch {
    return { jalur: null, aksi: null };
  }
}

/** Halaman callback menitipkan aksi/pesan untuk halaman tujuan. */
export function titipAksi(aksi: AksiTertunda | null) { ss.tulis(K_AKSI, aksi ? JSON.stringify(aksi) : null); }
export function titipPesanMasuk(kode: string) { ss.tulis(K_PESAN, kode); }

/* ── Keluar ──────────────────────────────────────────────────────────── */
export async function keluar() {
  try {
    await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include", headers: { "X-Organization-Slug": ORG } });
  } catch { /* tetap dibersihkan di sini */ }
  hapusToken();
  setel({ status: "keluar", nama: null, avatar: null, pengguna: null, notifikasi: null });
}

/* ── Modal masuk & aksi yang menunggu login ──────────────────────────── */
export type AksiTertunda = { jenis: string; data?: unknown };
export type PermintaanMasuk = { alasan: string | null; aksi: AksiTertunda | null; pesan: string | null; n: number };

let permintaan: PermintaanMasuk | null = null;
const pendengarModal = new Set<() => void>();
let nomor = 0;

/**
 * Minta pengguna masuk. `alasan` tampil di kepala modal ("Masuk dulu untuk…");
 * `aksi` dijalankan begitu berhasil — juga sesudah pulang dari Google.
 */
export function bukaMasuk(alasan?: string | null, aksi?: AksiTertunda | null, pesan?: string | null) {
  permintaan = { alasan: alasan ?? null, aksi: aksi ?? null, pesan: pesan ?? null, n: ++nomor };
  pendengarModal.forEach((f) => f());
}
export function tutupMasuk() {
  permintaan = null;
  pendengarModal.forEach((f) => f());
}
export function usePermintaanMasuk(): PermintaanMasuk | null {
  return useSyncExternalStore(
    (cb) => { pendengarModal.add(cb); return () => pendengarModal.delete(cb); },
    () => permintaan,
    () => null,
  );
}

const penangan = new Map<string, (data: unknown) => void>();

/** Jalankan aksi sekarang bila penanganannya terpasang; selain itu titipkan. */
export function jalankanAksi(aksi: AksiTertunda | null) {
  if (!aksi) return;
  const f = penangan.get(aksi.jenis);
  if (f) f(aksi.data);
  else titipAksi(aksi);
}

function cobaAksiTersimpan() {
  const v = ss.baca(K_AKSI);
  if (!v) return;
  try {
    const a = JSON.parse(v) as AksiTertunda;
    const f = penangan.get(a.jenis);
    if (!f) return;
    ss.tulis(K_AKSI, null);
    f(a.data);
  } catch {
    ss.tulis(K_AKSI, null);
  }
}

/** Pasang penangan aksi (mis. "merch:tambah"); aksi titipan langsung dijalankan bila sudah masuk. */
export function useAksiMasuk(jenis: string, fn: (data: unknown) => void) {
  useEffect(() => {
    penangan.set(jenis, fn);
    if (keadaan.status === "masuk") cobaAksiTersimpan();
    return () => {
      if (penangan.get(jenis) === fn) penangan.delete(jenis);
    };
  }, [jenis, fn]);
}

/**
 * Jalankan `aksi` bila sudah masuk; bila belum, buka modal masuk dengan alasan
 * dan jalankan aksinya sesudah berhasil.
 */
export function perluMasuk(alasan: string, aksi: AksiTertunda) {
  if (keadaan.status === "masuk") jalankanAksi(aksi);
  else bukaMasuk(alasan, aksi);
}

export const sesiKini = () => keadaan;
