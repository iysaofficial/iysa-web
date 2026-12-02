"use client";

import { panggilApi, type Jawaban } from "./sesi";

/**
 * Toko merch di situs resmi (2026-12-02) — klien `/api/merch-orders` dasbor.
 *
 * Kontrak (BE modules/merch-orders): jawaban `{status:'success', data}`,
 * galat `{status:'error', message, code, data?}`. Harga & total SELALU
 * dihitung server dari katalog; situs hanya mengirim id, ukuran, jumlah.
 *
 * Selama backend toko belum terpasang di produksi, rutenya dijawab 404
 * "Cannot GET" (HTML, bukan JSON) → `belumSiap`, dan panel menampilkan
 * "Toko sedang disiapkan". Begitu backend terpasang, jalur yang sama langsung
 * bekerja tanpa mengubah situs.
 */
export type AcaraAmbil = { id: string; name: string; acronym: string | null; year: string | number | null; slug: string | null; location: string | null; starts_at: string | null; ends_at: string | null };

export type StatusPesanan = "menunggu_bayar" | "lunas" | "diproses" | "dikirim" | "selesai" | "dibatalkan" | "kedaluwarsa";

export type Pesanan = {
  id: string;
  code: string;
  status: StatusPesanan;
  currency: string;
  subtotal: number;
  total: number;
  shipping_note: string;
  recipient_name: string;
  recipient_phone: string;
  delivery_method: "ambil_di_event" | "kirim";
  pickup_event: { id: string; name: string | null; acronym: string | null; year: string | null; location: string | null } | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_postal_code: string | null;
  items: { id: string; merchandise_id: string | null; name: string; size: string | null; qty: number; unit_price: number; line_total: number; image_url: string | null }[];
  payment: { snap_token?: string | null; redirect_url?: string | null; midtrans_status: string | null; payment_type: string | null; va_number: string | null; expires_at: string | null; paid_at: string | null };
  tracking_number: string | null;
  created_at: string;
  can_pay: boolean;
  can_cancel: boolean;
};

export type SesiBayar = { order: Pesanan; snap_token: string | null; redirect_url: string | null; reused?: boolean };

export type BadanPesanan = {
  items: { merchandise_id: string; size: string | null; qty: number }[];
  recipient_name: string;
  recipient_phone: string;
  delivery_method: "ambil_di_event" | "kirim";
  pickup_event_id?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_postal_code?: string | null;
  notes?: string | null;
};

/** Backend toko belum terpasang: 404 berbadan bukan-JSON ("Cannot GET …"). */
export const tokoBelumSiap = (j: Jawaban<unknown>) => j.status === 404 && (j.bukanJson || !j.kode);

export const ambilAcaraAmbil = () => panggilApi<{ events: AcaraAmbil[] }>("/merch-orders/pickup-events");
export const buatPesanan = (b: BadanPesanan) => panggilApi<SesiBayar>("/merch-orders", { metode: "POST", badan: b });
export const bayarLagi = (id: string) => panggilApi<SesiBayar>(`/merch-orders/${encodeURIComponent(id)}/pay`, { metode: "POST", badan: {} });
export const ambilPesanan = (id: string) => panggilApi<{ order: Pesanan }>(`/merch-orders/${encodeURIComponent(id)}`);

/** Salinan `CATATAN_ONGKIR` backend (aturan.ts) untuk ditampilkan SEBELUM pesanan dibuat; sesudahnya `order.shipping_note` yang dipakai. */
export const CATATAN_ONGKIR = {
  id: {
    ambil_di_event: "Diambil di lokasi acara yang dipilih, tanpa ongkos kirim.",
    kirim: "Total belum termasuk ongkos kirim. Ongkos kirim dikonfirmasi panitia dan ditagih terpisah.",
  },
  en: {
    ambil_di_event: "Picked up at the selected event venue — no shipping fee.",
    kirim: "The total excludes shipping. The committee confirms the shipping fee and bills it separately.",
  },
} as const;

export const sudahLunas = (s: StatusPesanan) => s === "lunas" || s === "diproses" || s === "dikirim" || s === "selesai";

export function pesanGalatToko(j: Jawaban<unknown>, en: boolean): string {
  const k = j.kode ?? "";
  const M: Record<string, [string, string]> = {
    "merch_order.invalid_size": ["Ukuran yang dipilih tidak tersedia untuk barang ini.", "The selected size isn't available for this item."],
    "merch_order.invalid_qty": ["Jumlah tiap barang 1–20.", "Each item's quantity must be 1–20."],
    "merch_order.item_unavailable": ["Ada barang yang sudah tidak tersedia. Hapus dari keranjang lalu coba lagi.", "An item is no longer available. Remove it from the cart and try again."],
    "merch_order.item_not_for_sale": ["Ada barang yang belum dijual. Hapus dari keranjang lalu coba lagi.", "An item isn't on sale yet. Remove it from the cart and try again."],
    "merch_order.insufficient_stock": [j.pesan ?? "Stok salah satu barang tidak mencukupi.", "Not enough stock for one of the items. Reduce the quantity and try again."],
    "merch_order.pickup_event_required": ["Pilih acara tempat mengambil pesanan.", "Choose the event where you'll pick up your order."],
    "merch_order.invalid_pickup_event": ["Acara itu sudah tidak bisa dipilih. Pilih acara lain.", "That event can no longer be chosen. Pick another one."],
    "merch_order.shipping_required": ["Alamat, kota, dan kode pos wajib diisi.", "Address, city and postal code are required."],
    "merch_order.already_paid": ["Pesanan ini sudah lunas.", "This order is already paid."],
    "merch_order.cancelled": ["Pesanan ini sudah dibatalkan.", "This order has been cancelled."],
    "merch_order.va_active": ["Virtual account pesanan ini masih aktif — selesaikan pembayaran di sana.", "This order's virtual account is still active — complete the payment there."],
    "merch_order.state_changed": ["Status pesanan baru saja berubah. Coba lagi.", "The order status just changed. Please try again."],
    "merch_order.not_found": ["Pesanan tidak ditemukan.", "Order not found."],
    "payment.status_unavailable": ["Status pembayaran belum bisa dicek ke Midtrans. Coba lagi beberapa menit lagi — jangan transfer ulang.", "Midtrans can't be reached to check the payment. Try again in a few minutes — don't transfer twice."],
    "payment.not_configured": ["Pembayaran belum aktif. Hubungi admin IYSA.", "Payments aren't enabled yet. Please contact IYSA."],
    perlu_masuk: ["Sesi berakhir. Masuk lagi untuk melanjutkan.", "Your session ended. Sign in again to continue."],
    jaringan: ["Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.", "Can't reach the server. Check your connection and try again."],
  };
  if (M[k]) return M[k][en ? 1 : 0];
  if (j.status === 429) return en ? "Too many payment attempts. Try again in a few minutes." : "Terlalu banyak percobaan pembayaran. Coba lagi beberapa menit lagi.";
  if (j.status === 400 && j.rincian?.length) return `${en ? "Check the form:" : "Periksa isian:"} ${j.rincian.join(" ")}`;
  if (j.status === 400) return en ? "Some details are invalid. Check the form and try again." : "Ada isian yang belum benar. Periksa lalu coba lagi.";
  if (j.status === 0) return M.jaringan[en ? 1 : 0];
  return en ? "Something went wrong. Please try again shortly." : (j.pesan ?? "Terjadi kendala. Coba lagi sebentar lagi.");
}

/* ── Midtrans Snap ────────────────────────────────────────────────────────
 * Kunci klien & alamat snap.js produksi sama dengan dasbor
 * (dashboard/.env.production VITE_MIDTRANS_CLIENT_KEY — kunci klien memang publik).
 *
 * Aturan insiden (BE CLAUDE.md "Pembayaran — insiden & invarian"):
 *  - SATU panel Snap: `snap.hide()` dulu sebelum `embed`; bila tetap ditolak
 *    "Invalid state transition", coba sekali lagi 400 ms kemudian.
 *  - Menutup panel TIDAK membatalkan apa pun. Situs ini tidak pernah
 *    membatalkan pesanan; pembatalan hanya dari dasbor oleh pembelinya.
 */
const SNAP_URL = "https://app.midtrans.com/snap/snap.js";
const KUNCI_KLIEN = "Mid-client-l65pJUpv17F8OBLc";

type OpsiSnap = {
  embedId: string;
  onSuccess?: (h: unknown) => void;
  onPending?: (h: unknown) => void;
  onError?: (h: unknown) => void;
  onClose?: () => void;
};
type Snap = { embed: (token: string, o: OpsiSnap) => void; hide?: () => void };
const snap = () => (window as Window & { snap?: Snap }).snap;

let janjiSnap: Promise<void> | null = null;
export function muatSnap(): Promise<void> {
  if (snap()?.embed) return Promise.resolve();
  if (janjiSnap) return janjiSnap;
  janjiSnap = new Promise<void>((ok, gagal) => {
    let s = document.getElementById("midtrans-snap") as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement("script");
      s.id = "midtrans-snap";
      s.src = SNAP_URL;
      s.setAttribute("data-client-key", KUNCI_KLIEN);
      document.body.appendChild(s);
    }
    s.addEventListener("load", () => ok(), { once: true });
    s.addEventListener(
      "error",
      () => {
        s?.remove();
        janjiSnap = null;
        gagal(new Error("snap.js gagal dimuat"));
      },
      { once: true },
    );
    if (snap()?.embed) ok();
  });
  return janjiSnap;
}

export function tanamSnap(token: string, opsi: OpsiSnap, onBentrok: (e: unknown) => void) {
  const s = snap();
  if (!s?.embed) throw new Error("snap_tidak_siap");
  try { s.hide?.(); } catch { /* tidak ada panel terbuka */ }
  const pasang = () => s.embed(token, opsi);
  try {
    pasang();
  } catch (e) {
    if (!/state transition|not allowed to be called/i.test(String((e as Error)?.message ?? e))) throw e;
    try { s.hide?.(); } catch { /* abaikan */ }
    setTimeout(() => {
      try { pasang(); } catch (e2) { onBentrok(e2); }
    }, 400);
  }
}

export function sembunyikanSnap() {
  try { snap()?.hide?.(); } catch { /* abaikan */ }
}
