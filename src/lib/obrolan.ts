"use client";

import { useSyncExternalStore } from "react";
import { DASBOR, tokenAksesKini } from "@/lib/sesi";

/**
 * Live chat situs (2026-12-02) — klien widget untuk `/api/live-chat` di
 * backend dasbor (modules/obrolan-web). Asisten AI yang sama dengan bot
 * WhatsApp; staf Divisi Kemitraan bisa mengambil alih dari dasbor.
 *
 * ── Sesi ────────────────────────────────────────────────────────────────
 * Token acak dari server disimpan di localStorage, jadi percakapan bertahan
 * lintas halaman & muat ulang. Sesi baru dibuat HANYA saat panel dibuka
 * pertama kali (tidak ada baris DB per kunjungan). Bila pengunjung sedang
 * masuk akun, token akses dasbor ikut dikirim — bot boleh membahas tim
 * miliknya; keluar/berganti akun → server menolak sesi lama → mulai baru.
 *
 * ── Waktu nyata ─────────────────────────────────────────────────────────
 * SSE dibaca dengan `fetch` + header (bukan EventSource) supaya token tidak
 * pernah masuk URL/log. Putus → sambung lagi dengan `after=<id terakhir>`
 * (jeda naik 1→30 dtk). Selama aliran mati dan ada yang ditunggu, pesan
 * baru ditarik tiap 4 dtk sebagai cadangan.
 *
 * ── Backend belum siap ──────────────────────────────────────────────────
 * 404 / bukan JSON / jaringan gagal → fase `disiapkan`: panel menampilkan
 * "Chat sedang disiapkan" + tautan WhatsApp. Begitu backend terpasang,
 * widget langsung jalan tanpa rilis situs.
 */
export const API_OBROLAN = (process.env.NEXT_PUBLIC_CHAT_API || `${DASBOR}/api/live-chat`).replace(/\/+$/, "");
export const WA_KANTOR = "6288213248890";

export type Oleh = "pengunjung" | "bot" | "staf" | "sistem";
export type Pesan = { id: number; oleh: Oleh; isi: string; nama: string | null; dibuat: string; sementara?: boolean; gagal?: boolean };
export type StatusObrolan = "bot" | "menunggu_staf" | "ditangani" | "selesai";
export type Setelan = {
  aktif: boolean; bot_aktif: boolean; nama_asisten: string; sapaan: string; chip: string[];
  jam_kerja: string; staf_online: boolean; batas_isi: number;
};
export type Fase = "awal" | "memuat" | "siap" | "disiapkan" | "mati";
export type KeadaanObrolan = {
  fase: Fase;
  setelan: Setelan | null;
  status: StatusObrolan;
  staf: string | null;
  pesan: Pesan[];
  draf: string | null;
  mengetik: boolean;
  belumDibaca: number;
  terhubung: boolean;
  galat: string | null;
  buka: boolean;
};

const K_TOKEN = "iysa-obrolan:token";
const K_DILIHAT = "iysa-obrolan:dilihat";
const ls = {
  baca: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  tulis: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* mode privat */ } },
};

const AWAL: KeadaanObrolan = {
  fase: "awal", setelan: null, status: "bot", staf: null, pesan: [], draf: null, mengetik: false,
  belumDibaca: 0, terhubung: false, galat: null, buka: false,
};
let k: KeadaanObrolan = AWAL;
const pendengar = new Set<() => void>();
function setel(p: Partial<KeadaanObrolan>) {
  k = { ...k, ...p };
  pendengar.forEach((f) => f());
}

let bahasa: "id" | "en" = "id";
let token: string | null = null;
let hentiAliran: (() => void) | null = null;
let janjiSesi: Promise<boolean> | null = null;
let pewaktuMengetik: ReturnType<typeof setTimeout> | undefined;

const idTerakhir = () => k.pesan.reduce((m, p) => (!p.sementara && p.id > m ? p.id : m), 0);

function kepala(json = false): Record<string, string> {
  const h: Record<string, string> = {};
  if (json) h["Content-Type"] = "application/json";
  if (token) h["X-Live-Chat-Token"] = token;
  const akses = tokenAksesKini();
  if (akses) h.Authorization = `Bearer ${akses}`;
  return h;
}

type Jawab<T> = { ok: boolean; status: number; data: T | null; pesan: string | null; kode: string | null; bukanApi: boolean };
async function panggil<T>(jalur: string, init: RequestInit = {}): Promise<Jawab<T>> {
  try {
    const r = await fetch(`${API_OBROLAN}${jalur}`, { ...init, cache: "no-store" });
    const teks = await r.text();
    let j: { data?: T; message?: string; code?: string } | null = null;
    try { j = teks ? JSON.parse(teks) : null; } catch { j = null; }
    return { ok: r.ok && !!j, status: r.status, data: (j?.data as T) ?? null, pesan: j?.message ?? null, kode: j?.code ?? null, bukanApi: !j || r.status === 404 };
  } catch {
    return { ok: false, status: 0, data: null, pesan: null, kode: "jaringan", bukanApi: true };
  }
}

/* ── Pesan masuk: gabung, hitung belum dibaca ───────────────────────── */
function hitungBelum(pesan: Pesan[]): number {
  const dilihat = Number(ls.baca(K_DILIHAT) ?? 0);
  return pesan.filter((p) => p.oleh !== "pengunjung" && !p.sementara && p.id > dilihat).length;
}
export function tandaiDilihat() {
  const id = idTerakhir();
  if (id) ls.tulis(K_DILIHAT, String(id));
  if (k.belumDibaca) setel({ belumDibaca: 0 });
}
function terima(baru: Pesan[]) {
  if (!baru.length) return;
  const ada = new Set(k.pesan.filter((p) => !p.sementara).map((p) => p.id));
  const tambah = baru.filter((p) => !ada.has(p.id));
  if (!tambah.length) return;
  /* Pesan pengunjung dari server menggantikan salinan sementaranya (isi sama). */
  let lama = k.pesan;
  for (const p of tambah.filter((x) => x.oleh === "pengunjung")) {
    const i = lama.findIndex((x) => x.sementara && x.isi === p.isi);
    if (i >= 0) lama = [...lama.slice(0, i), ...lama.slice(i + 1)];
  }
  const pesan = [...lama, ...tambah].sort((a, b) => (a.sementara ? 1 : 0) - (b.sementara ? 1 : 0) || a.id - b.id);
  const adaBot = tambah.some((p) => p.oleh === "bot" || p.oleh === "sistem");
  setel({ pesan, ...(adaBot ? { draf: null, mengetik: false } : {}) });
  if (k.buka && document.visibilityState === "visible") tandaiDilihat();
  else setel({ belumDibaca: hitungBelum(k.pesan) });
}

/* ── Setelan & sesi ─────────────────────────────────────────────────── */
async function muatSetelan(): Promise<boolean> {
  const r = await panggil<Setelan>(`/config?lang=${bahasa}`);
  if (!r.ok || !r.data) {
    setel({ fase: "disiapkan" });
    return false;
  }
  setel({ setelan: r.data, fase: r.data.aktif ? (k.fase === "siap" ? "siap" : "awal") : "mati" });
  return r.data.aktif;
}

type HasilSesi = { token: string | null; obrolan: { id: string; status: StatusObrolan; staf: string | null } | null; pesan: Pesan[]; setelan: Setelan };
function mulaiSesi(paksaBaru = false): Promise<boolean> {
  if (janjiSesi) return janjiSesi;
  janjiSesi = (async () => {
    setel({ fase: k.fase === "siap" ? "siap" : "memuat", galat: null });
    if (paksaBaru) { token = null; ls.tulis(K_TOKEN, null); }
    const r = await panggil<HasilSesi>("/sessions", {
      method: "POST", headers: kepala(true),
      body: JSON.stringify({ token: token ?? ls.baca(K_TOKEN), halaman: location.pathname, bahasa }),
    });
    if (!r.ok || !r.data) {
      setel({ fase: r.bukanApi ? "disiapkan" : "awal", galat: r.bukanApi ? null : (r.pesan ?? null) });
      return false;
    }
    const d = r.data;
    if (!d.obrolan) { setel({ fase: "mati", setelan: d.setelan }); return false; }
    if (d.token) {
      /* Sesi baru: penanda "sudah dilihat" milik sesi lama tidak berlaku. */
      token = d.token;
      ls.tulis(K_TOKEN, d.token);
      ls.tulis(K_DILIHAT, null);
    } else {
      token = token ?? ls.baca(K_TOKEN);
    }
    k = { ...k, pesan: [], draf: null };
    setel({ fase: "siap", setelan: d.setelan, status: d.obrolan.status, staf: d.obrolan.staf });
    terima(d.pesan);
    sambungAliran();
    return true;
  })().finally(() => { janjiSesi = null; });
  return janjiSesi;
}

/** Sesi ditolak (keluar akun, token hilang di server) → mulai bersih. */
async function sesiHilang() {
  hentiAliran?.();
  hentiAliran = null;
  token = null;
  ls.tulis(K_TOKEN, null);
  setel({ pesan: [], status: "bot", staf: null, draf: null, mengetik: false, belumDibaca: 0 });
  if (k.buka) await mulaiSesi(true);
}

/* ── Aliran SSE ─────────────────────────────────────────────────────── */
function uraiBingkai(teks: string) {
  const bingkai: Array<{ event: string; data: string }> = [];
  const potong = teks.replace(/\r\n?/g, "\n").split("\n\n");
  const sisa = potong.pop() ?? "";
  for (const blok of potong) {
    let event = "message";
    const data: string[] = [];
    for (const b of blok.split("\n")) {
      if (!b || b.startsWith(":")) continue;
      const i = b.indexOf(":");
      const kunci = i < 0 ? b : b.slice(0, i);
      const nilai = i < 0 ? "" : b.slice(i + 1).replace(/^ /, "");
      if (kunci === "event") event = nilai;
      else if (kunci === "data") data.push(nilai);
    }
    if (data.length) bingkai.push({ event, data: data.join("\n") });
  }
  return { bingkai, sisa };
}

function olahBingkai(event: string, data: string) {
  let d: Record<string, unknown>;
  try { d = JSON.parse(data); } catch { return; }
  if (event === "pesan") terima([d as unknown as Pesan]);
  else if (event === "potongan") setel({ draf: (k.draf ?? "") + String(d.potongan ?? ""), mengetik: true });
  else if (event === "mengetik") setel({ mengetik: !!d.aktif, ...(d.aktif ? {} : { draf: null }) });
  else if (event === "status") setel({ status: d.status as StatusObrolan, staf: (d.staf as string | null) ?? null });
}

function sambungAliran() {
  hentiAliran?.();
  const ctrl = new AbortController();
  hentiAliran = () => ctrl.abort();
  let jeda = 1000;
  void (async () => {
    while (!ctrl.signal.aborted && token) {
      try {
        const r = await fetch(`${API_OBROLAN}/stream?after=${idTerakhir()}`, { headers: { ...kepala(), Accept: "text/event-stream" }, signal: ctrl.signal, cache: "no-store" });
        if (r.status === 401) { void sesiHilang(); return; }
        if (!r.ok || !r.body) throw new Error(String(r.status));
        setel({ terhubung: true });
        const mulai = Date.now();
        const baca = r.body.getReader();
        const dec = new TextDecoder();
        let sisa = "";
        for (;;) {
          const { value, done } = await baca.read();
          if (done) break;
          const h = uraiBingkai(sisa + dec.decode(value, { stream: true }));
          sisa = h.sisa;
          h.bingkai.forEach((b) => olahBingkai(b.event, b.data));
        }
        if (Date.now() - mulai > 10_000) jeda = 1000;
      } catch {
        if (ctrl.signal.aborted) return;
      }
      setel({ terhubung: false });
      await new Promise((ok) => setTimeout(ok, jeda + Math.random() * 500));
      jeda = Math.min(jeda * 2, 30_000);
    }
  })();
}

/* Cadangan saat aliran mati: tarik pesan baru selama menunggu balasan. */
let pewaktuTarik: ReturnType<typeof setInterval> | null = null;
function jagaTarik() {
  if (pewaktuTarik) return;
  pewaktuTarik = setInterval(async () => {
    if (!token || k.terhubung || document.visibilityState !== "visible") return;
    const menunggu = k.mengetik || k.status !== "bot" || k.pesan.some((p) => p.sementara);
    if (!menunggu && !k.buka) return;
    const r = await panggil<{ pesan: Pesan[]; obrolan: { status: StatusObrolan; staf: string | null } }>(`/messages?after=${idTerakhir()}`, { headers: kepala() });
    if (r.status === 401) { void sesiHilang(); return; }
    if (r.ok && r.data) {
      setel({ status: r.data.obrolan.status, staf: r.data.obrolan.staf });
      terima(r.data.pesan);
    }
  }, 4000);
}

/* ── API untuk komponen ─────────────────────────────────────────────── */
let sudahMulai = false;
/** Dipanggil sekali saat situs tenang: setelan + lanjutkan sesi lama (bila ada). */
export function mulaiObrolan(lokal: "id" | "en") {
  bahasa = lokal;
  if (sudahMulai) return;
  sudahMulai = true;
  token = ls.baca(K_TOKEN);
  jagaTarik();
  void muatSetelan().then((aktif) => { if (aktif && token) void mulaiSesi(); });
}

export async function bukaObrolan(lokal: "id" | "en") {
  bahasa = lokal;
  setel({ buka: true });
  if (!sudahMulai) mulaiObrolan(lokal);
  if (k.fase === "disiapkan" || k.fase === "mati" || !k.setelan) {
    const aktif = await muatSetelan();
    if (!aktif) return;
  }
  if (k.fase !== "siap") await mulaiSesi();
  tandaiDilihat();
}
export function tutupObrolan() { setel({ buka: false }); }

export async function kirimPesan(isi: string): Promise<boolean> {
  const teks = isi.trim();
  if (!teks) return false;
  if (k.fase !== "siap" && !(await mulaiSesi())) return false;
  const sementara: Pesan = { id: Date.now(), oleh: "pengunjung", isi: teks, nama: null, dibuat: new Date().toISOString(), sementara: true };
  setel({ pesan: [...k.pesan, sementara], galat: null });
  const r = await panggil<{ pesan: Pesan }>("/messages", { method: "POST", headers: kepala(true), body: JSON.stringify({ isi: teks }) });
  if (r.status === 401) { await sesiHilang(); return kirimPesan(teks); }
  if (!r.ok || !r.data) {
    setel({
      pesan: k.pesan.map((p) => (p === sementara ? { ...p, gagal: true } : p)),
      galat: r.pesan ?? (bahasa === "en" ? "Message not sent. Check your connection and try again." : "Pesan belum terkirim. Periksa koneksi lalu coba lagi."),
    });
    return false;
  }
  setel({ pesan: k.pesan.filter((p) => p !== sementara) });
  const milikku = r.data.pesan;
  terima([milikku]);
  /* Indikator mengetik sampai balasan tiba — kecuali balasannya sudah lebih dulu datang lewat aliran. */
  const sudahDijawab = k.pesan.some((p) => p.oleh !== "pengunjung" && p.id > milikku.id);
  if (k.status === "bot" && !sudahDijawab) {
    setel({ mengetik: true });
    clearTimeout(pewaktuMengetik);
    pewaktuMengetik = setTimeout(() => { if (k.mengetik && !k.draf) setel({ mengetik: false }); }, 45_000);
  }
  return true;
}

export function ulangiPesan(p: Pesan) {
  setel({ pesan: k.pesan.filter((x) => x !== p) });
  return kirimPesan(p.isi);
}

export async function mintaStaf(): Promise<void> {
  if (k.fase !== "siap" && !(await mulaiSesi())) return;
  const r = await panggil<{ obrolan: { status: StatusObrolan; staf: string | null } }>("/handover", { method: "POST", headers: kepala(true), body: "{}" });
  if (r.status === 401) { await sesiHilang(); return; }
  if (r.ok && r.data) setel({ status: r.data.obrolan.status, staf: r.data.obrolan.staf });
  else setel({ galat: r.pesan ?? (bahasa === "en" ? "Could not reach staff right now." : "Belum bisa menghubungi staf saat ini.") });
}

/** Mulai percakapan baru (pengunjung menghapus riwayatnya sendiri dari peramban ini). */
export async function percakapanBaru() {
  hentiAliran?.();
  hentiAliran = null;
  token = null;
  ls.tulis(K_TOKEN, null);
  ls.tulis(K_DILIHAT, null);
  k = { ...k, pesan: [], draf: null, mengetik: false, status: "bot", staf: null, belumDibaca: 0, fase: "awal" };
  setel({});
  await mulaiSesi(true);
}

export function bersihkanGalat() { if (k.galat) setel({ galat: null }); }

function langgan(cb: () => void) {
  pendengar.add(cb);
  return () => { pendengar.delete(cb); };
}
export function useObrolan(): KeadaanObrolan {
  return useSyncExternalStore(langgan, () => k, () => AWAL);
}

/* Diekspor untuk uji. */
export const _uji = { uraiBingkai };
