"use client";

import { useSyncExternalStore } from "react";

/**
 * Keranjang merch di peramban (2026-12-01). Disimpan di localStorage — hanya
 * kenyamanan; pesanan sebenarnya dibuat & dihitung ulang server dasbor saat
 * checkout (harga dari katalog, bukan dari sini).
 *
 * Checkout di situs sendiri sejak 2026-12-02 (toko-checkout.tsx → POST
 * /api/merch-orders); menambah ke keranjang & checkout wajib masuk dulu.
 */
export type BarisKeranjang = { id: string; ukuran: string | null; qty: number; nama: string; gambar: string | null; harga: number | null };

const KUNCI = "iysa-keranjang-merch";
const PERISTIWA = "iysa-keranjang";
let cache: BarisKeranjang[] | null = null;
const KOSONG: BarisKeranjang[] = [];

function baca(): BarisKeranjang[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI) ?? "[]");
    cache = Array.isArray(v) ? v : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function tulis(isi: BarisKeranjang[]) {
  cache = isi;
  try {
    localStorage.setItem(KUNCI, JSON.stringify(isi));
  } catch {
    /* mode privat: tetap jalan di memori */
  }
  window.dispatchEvent(new Event(PERISTIWA));
}

const langgan = (cb: () => void) => {
  const ulang = () => {
    cache = null;
    cb();
  };
  window.addEventListener(PERISTIWA, cb);
  window.addEventListener("storage", ulang);
  return () => {
    window.removeEventListener(PERISTIWA, cb);
    window.removeEventListener("storage", ulang);
  };
};

export function useKeranjang(): BarisKeranjang[] {
  return useSyncExternalStore(langgan, baca, () => KOSONG);
}

const sama = (a: BarisKeranjang, id: string, ukuran: string | null) => a.id === id && a.ukuran === ukuran;

export const keranjang = {
  tambah(b: BarisKeranjang) {
    const isi = baca();
    const ada = isi.find((x) => sama(x, b.id, b.ukuran));
    tulis(ada ? isi.map((x) => (x === ada ? { ...x, qty: Math.min(20, x.qty + b.qty) } : x)) : [...isi, b]);
  },
  ubahQty(id: string, ukuran: string | null, qty: number) {
    tulis(qty <= 0 ? baca().filter((x) => !sama(x, id, ukuran)) : baca().map((x) => (sama(x, id, ukuran) ? { ...x, qty: Math.min(20, qty) } : x)));
  },
  hapus(id: string, ukuran: string | null) {
    tulis(baca().filter((x) => !sama(x, id, ukuran)));
  },
  kosongkan() {
    tulis([]);
  },
  /** Buang baris yang sudah jadi pesanan (checkout dari keranjang). */
  buangYangDipesan(dipesan: { id: string; ukuran: string | null }[]) {
    tulis(baca().filter((x) => !dipesan.some((d) => sama(x, d.id, d.ukuran))));
  },
};

export const jumlahBarang = (isi: BarisKeranjang[]) => isi.reduce((n, x) => n + x.qty, 0);

/** Buka panel merch dari mana saja (navbar, gelembung). */
export const PERISTIWA_PANEL = "iysa-merch:buka";
export type TampilanPanel = "katalog" | "keranjang" | "checkout";
export function bukaPanelMerch(tampilan: TampilanPanel = "katalog") {
  window.dispatchEvent(new CustomEvent(PERISTIWA_PANEL, { detail: tampilan }));
}
