/**
 * Topik formulir kontak (2026-12-02) — dipakai formulir (peramban) DAN rute
 * /api/contact (server), supaya isian yang diminta dan yang divalidasi tidak
 * bisa berbeda.
 *
 * Nilai topik berbahasa Inggris karena ikut tampil di URL (`/contact?topic=payment`).
 * Topik menentukan isian tambahan:
 *  - `ajang`    → isian "Ajang & tahun" WAJIB + "Tim / ketua / username" opsional.
 *                 Tanpa nama ajang admin harus membalas dulu untuk bertanya
 *                 ajang yang mana — satu putaran surel terbuang.
 *  - `lembaga`  → isian institusi WAJIB (kerja sama tanpa nama lembaga tak bisa diproses).
 */
export type Topik = "registration" | "payment" | "results" | "exam" | "partnership" | "media" | "other";

export type DefinisiTopik = {
  nilai: Topik;
  ikon: string;
  ajang: boolean;
  lembaga: boolean;
  label: { id: string; en: string };
};

export const TOPIK: DefinisiTopik[] = [
  { nilai: "registration", ikon: "M4 5h16v14H4zM8 9h8M8 13h5", ajang: true, lembaga: false, label: { id: "Pendaftaran & data tim", en: "Registration & team data" } },
  { nilai: "payment", ikon: "M3 7h18v10H3zM3 11h18M7 15h3", ajang: true, lembaga: false, label: { id: "Pembayaran & tagihan", en: "Payments & invoices" } },
  { nilai: "exam", ikon: "M5 4h14v12H5zM9 20h6M12 16v4", ajang: true, lembaga: false, label: { id: "Ujian CBT olimpiade", en: "Olympiad CBT exam" } },
  { nilai: "results", ikon: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z", ajang: true, lembaga: false, label: { id: "Hasil & sertifikat", en: "Results & certificates" } },
  { nilai: "partnership", ikon: "M8 11l3 3 5-6M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0", ajang: false, lembaga: true, label: { id: "Kerja sama & kunjungan", en: "Partnership & visits" } },
  { nilai: "media", ikon: "M4 6h12v12H4zM16 10l4-2v8l-4-2", ajang: false, lembaga: false, label: { id: "Media & publikasi", en: "Media & press" } },
  { nilai: "other", ikon: "M12 17h.01M9.1 9a3 3 0 1 1 4.2 2.8c-.8.4-1.3 1.1-1.3 2v.2", ajang: false, lembaga: false, label: { id: "Lainnya", en: "Something else" } },
];

export const cariTopik = (v: unknown) => TOPIK.find((t) => t.nilai === v);

/** Batas panjang isian — sama di formulir (maxLength) dan server (potong). */
export const BATAS = {
  nama: 120,
  surel: 200,
  telepon: 24,
  lembaga: 160,
  ajang: 120,
  tim: 160,
  perihal: 160,
  pesan: 4000,
  pesanMin: 10,
} as const;

/** Nomor telepon/WA longgar: angka, spasi, +, -, (), 7–20 digit. */
export const polaTelepon = /^\+?[0-9 ()-]{7,24}$/;
export const polaSurel = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
