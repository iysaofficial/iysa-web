"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { gambarDashboard } from "@/lib/dashboard-event";
import { keranjang, type BarisKeranjang } from "@/lib/keranjang";
import { DASBOR, bukaMasuk, muatPengguna, useSesi } from "@/lib/sesi";
import {
  CATATAN_ONGKIR, ambilAcaraAmbil, ambilPesanan, bayarLagi, buatPesanan, muatSnap, pesanGalatToko, sembunyikanSnap, sudahLunas, tanamSnap, tokoBelumSiap,
  type AcaraAmbil, type Pesanan, type SesiBayar,
} from "@/lib/toko";
import { Ikon, type NamaIkon } from "./akun-ikon";

/**
 * Checkout DI SITUS (2026-12-02) — tanpa pindah ke dasbor.
 *
 * isi  → tinjau barang, cara terima (dua kartu besar: ambil di event / kirim
 *        ke alamat), penerima (diisi dari akun), catatan, ringkasan menempel,
 *        catatan ongkir dari backend;
 * bayar → POST /api/merch-orders → Midtrans Snap ditanam di panel;
 * status → pesanan dipantau (GET /:id) sampai lunas atau waktu pantau habis;
 *          tombol "Bayar" bila masih bisa dibayar; tautan "Pesanan saya".
 *
 * Situs ini TIDAK PERNAH membatalkan pesanan — menutup panel/Snap membiarkan
 * pesanannya menunggu bayar (aturan insiden pembayaran 12 Nov).
 */
type Fase =
  | { jenis: "muat" }
  | { jenis: "belum-siap" }
  | { jenis: "isi" }
  | { jenis: "bayar"; sesi: SesiBayar }
  | { jenis: "status"; order: Pesanan; catatan?: string };

const K_PENERIMA = "iysa-toko:penerima";
const rupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
const WA_ADMIN = "6288213248890";

type Penerima = { nama: string; telepon: string; alamat: string; kota: string; kodePos: string };

export function Checkout({
  en,
  baris,
  sumber,
  onKembali,
  onKatalog,
}: {
  en: boolean;
  baris: BarisKeranjang[];
  sumber: "keranjang" | "langsung";
  onKembali: () => void;
  onKatalog: () => void;
}) {
  const T = teksCheckout(en);
  const sesi = useSesi();
  const [fase, setFase] = useState<Fase>({ jenis: "muat" });
  const [acara, setAcara] = useState<AcaraAmbil[]>([]);
  const [metode, setMetode] = useState<"ambil_di_event" | "kirim" | null>(null);
  const [acaraId, setAcaraId] = useState<string | null>(null);
  const [p, setP] = useState<Penerima>(() => {
    try {
      return { nama: "", telepon: "", alamat: "", kota: "", kodePos: "", ...JSON.parse(localStorage.getItem(K_PENERIMA) ?? "{}") };
    } catch {
      return { nama: "", telepon: "", alamat: "", kota: "", kodePos: "" };
    }
  });
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [salah, setSalah] = useState<Partial<Record<"nama" | "telepon" | "metode" | "acara" | "alamat" | "kota" | "kodePos", true>>>({});
  const [sibuk, setSibuk] = useState(false);

  const subtotal = baris.reduce((t, x) => t + (x.harga ?? 0) * x.qty, 0);
  const jumlah = baris.reduce((t, x) => t + x.qty, 0);

  /* Muat profil (isian penerima) & daftar acara pengambilan. */
  useEffect(() => {
    if (sesi.status !== "masuk") return;
    let hidup = true;
    (async () => {
      const [u, a] = await Promise.all([muatPengguna(), ambilAcaraAmbil()]);
      if (!hidup) return;
      if (u) setP((l) => (l.nama ? l : { ...l, nama: u.nama }));
      if (tokoBelumSiap(a)) return setFase({ jenis: "belum-siap" });
      if (a.kode === "perlu_masuk") return bukaMasuk(T.alasanCheckout, { jenis: "merch:checkout" });
      setAcara(a.data?.events ?? []);
      if (!a.ok) setGalat(pesanGalatToko(a, en));
      setFase((f) => (f.jenis === "muat" ? { jenis: "isi" } : f));
    })();
    return () => {
      hidup = false;
    };
  }, [sesi.status, en, T.alasanCheckout]);

  const ubahP = (k: keyof Penerima, v: string) => {
    setP((l) => ({ ...l, [k]: v }));
    setSalah((s) => ({ ...s, [k]: undefined }));
  };

  const periksa = () => {
    const s: typeof salah = {};
    if (!p.nama.trim()) s.nama = true;
    if (!/^[+0-9 ()-]{6,30}$/.test(p.telepon.trim())) s.telepon = true;
    if (!metode) s.metode = true;
    if (metode === "ambil_di_event" && !acaraId) s.acara = true;
    if (metode === "kirim") {
      if (!p.alamat.trim()) s.alamat = true;
      if (!p.kota.trim()) s.kota = true;
      if (!/^[0-9A-Za-z -]{3,10}$/.test(p.kodePos.trim())) s.kodePos = true;
    }
    setSalah(s);
    return Object.keys(s).length === 0;
  };

  const bayar = async () => {
    if (sibuk) return;
    setGalat(null);
    if (!periksa()) {
      setGalat(T.lengkapi);
      return;
    }
    setSibuk(true);
    try {
      localStorage.setItem(K_PENERIMA, JSON.stringify({ telepon: p.telepon.trim(), alamat: p.alamat.trim(), kota: p.kota.trim(), kodePos: p.kodePos.trim() }));
    } catch { /* abaikan */ }
    const j = await buatPesanan({
      items: baris.map((b) => ({ merchandise_id: b.id, size: b.ukuran, qty: b.qty })),
      recipient_name: p.nama.trim(),
      recipient_phone: p.telepon.trim(),
      delivery_method: metode!,
      pickup_event_id: metode === "ambil_di_event" ? acaraId : null,
      shipping_address: metode === "kirim" ? p.alamat.trim() : null,
      shipping_city: metode === "kirim" ? p.kota.trim() : null,
      shipping_postal_code: metode === "kirim" ? p.kodePos.trim() : null,
      notes: catatan.trim() || null,
    });
    const buangDariKeranjang = () => sumber === "keranjang" && keranjang.buangYangDipesan(baris.map((b) => ({ id: b.id, ukuran: b.ukuran })));
    if (j.ok && j.data) {
      buangDariKeranjang();
      setSibuk(false);
      setFase(j.data.snap_token ? { jenis: "bayar", sesi: j.data } : { jenis: "status", order: j.data.order });
      return;
    }
    /* 502 + order_id: pesanan tersimpan, Snap gagal dibuka → tampilkan pesanan + tombol Bayar. */
    const idTersimpan = typeof j.dataGalat?.order_id === "string" ? j.dataGalat.order_id : null;
    if (idTersimpan) {
      buangDariKeranjang();
      const o = await ambilPesanan(idTersimpan);
      setSibuk(false);
      if (o.data?.order) return setFase({ jenis: "status", order: o.data.order, catatan: T.snapGagal });
      setGalat(T.snapGagal);
      return;
    }
    setSibuk(false);
    if (tokoBelumSiap(j)) return setFase({ jenis: "belum-siap" });
    if (j.kode === "perlu_masuk") return bukaMasuk(T.alasanCheckout, { jenis: "merch:checkout" });
    setGalat(pesanGalatToko(j, en));
  };

  /* ── Belum masuk (mis. sesi berakhir di tengah jalan) ── */
  if (sesi.status !== "masuk" && fase.jenis !== "bayar" && fase.jenis !== "status") {
    return (
      <Keadaan ikon="gembok" judul={T.perluMasuk} ket={T.perluMasukKet}>
        <button type="button" className="tombol mt-4" onClick={() => bukaMasuk(T.alasanCheckout, { jenis: "merch:checkout" })}>
          {T.masuk}<span aria-hidden className="elektron"><span>→</span></span>
        </button>
      </Keadaan>
    );
  }

  if (fase.jenis === "muat") {
    return (
      <div className="grid place-items-center py-16">
        <span className="akun-putar" aria-label={T.memuat} />
      </div>
    );
  }

  if (fase.jenis === "belum-siap") {
    const wa = `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent(`Halo Admin IYSA, saya ingin memesan merchandise: ${baris.map((b) => `${b.nama}${b.ukuran ? ` (${b.ukuran})` : ""} ×${b.qty}`).join(", ")}.`)}`;
    return (
      <Keadaan ikon="kotak" judul={T.siapkan} ket={T.siapkanKet}>
        <div className="mt-4 flex w-full max-w-xs flex-col gap-2">
          <a href={wa} target="_blank" rel="noreferrer" className="tombol justify-between">
            {T.pesanWa}<span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
          </a>
          <button type="button" className="tombol tombol-garis justify-between" onClick={onKembali}>
            {T.kembali}<span aria-hidden className="elektron"><span>←</span></span>
          </button>
        </div>
      </Keadaan>
    );
  }

  if (fase.jenis === "bayar") {
    return <TahapBayar en={en} sesi={fase.sesi} keStatus={(o, c) => setFase({ jenis: "status", order: o, catatan: c })} />;
  }

  if (fase.jenis === "status") {
    return <TahapStatus en={en} awal={fase.order} catatan={fase.catatan} keBayar={(s) => setFase({ jenis: "bayar", sesi: s })} onKatalog={onKatalog} />;
  }

  /* ── Isian ── */
  const catatanOngkir = metode ? CATATAN_ONGKIR[en ? "en" : "id"][metode] : null;
  return (
    <div className="toko-checkout">
      <div className="toko-checkout-utama">
        <button type="button" className="merch-kembali mb-3 inline-flex items-center gap-1" onClick={onKembali}>
          <Ikon nama="kiri" className="h-4 w-4" /> {sumber === "keranjang" ? T.keKeranjang : T.kembali}
        </button>
        <Langkah n={1} judul={T.tinjau}>
          <ul className="flex flex-col gap-2">
            {baris.map((b) => (
              <li key={`${b.id}-${b.ukuran}`} className="toko-butir">
                {b.gambar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={gambarDashboard(b.gambar, 128)} alt="" className="merch-baris-foto" />
                ) : <span className="merch-baris-foto" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-bold text-[var(--ink)]">{b.nama}</span>
                  <span className="block text-[12px] text-[var(--ink-muted)]">{b.ukuran ? `${T.ukuran} ${b.ukuran} · ` : ""}{b.qty} × {b.harga ? rupiah(b.harga) : "—"}</span>
                </span>
                {b.harga && <span className="tnum text-[13.5px] font-bold text-[var(--navy)]">{rupiah(b.harga * b.qty)}</span>}
              </li>
            ))}
          </ul>
        </Langkah>

        <Langkah n={2} judul={T.caraTerima} galat={salah.metode ? T.pilihCara : undefined}>
          <div role="radiogroup" aria-label={T.caraTerima} className="toko-cara">
            <KartuCara
              aktif={metode === "ambil_di_event"}
              ikon="pin"
              judul={T.ambil}
              ket={acara.length ? T.ambilKet : T.ambilKosong}
              lencana={T.gratis}
              mati={!acara.length}
              onPilih={() => { setMetode("ambil_di_event"); setSalah((s) => ({ ...s, metode: undefined })); }}
            />
            <KartuCara
              aktif={metode === "kirim"}
              ikon="truk"
              judul={T.kirim}
              ket={T.kirimKet}
              lencana={T.ongkirTerpisah}
              onPilih={() => { setMetode("kirim"); setSalah((s) => ({ ...s, metode: undefined })); }}
            />
          </div>

          {metode === "ambil_di_event" && (
            <div className="toko-sub" role="radiogroup" aria-label={T.pilihAcara}>
              <p className="toko-label">{T.pilihAcara}</p>
              {acara.map((a) => {
                const on = acaraId === a.id;
                return (
                  <button key={a.id} type="button" role="radio" aria-checked={on} className={`toko-acara ${on ? "is-aktif" : ""} ${salah.acara ? "is-salah" : ""}`} onClick={() => { setAcaraId(a.id); setSalah((s) => ({ ...s, acara: undefined })); }}>
                    <span className="toko-acara-radio" aria-hidden />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-[13.5px] font-bold text-[var(--ink)]">{a.acronym ? `${a.acronym} ${a.year ?? ""}`.trim() : a.name}</span>
                      {a.acronym && <span className="block truncate text-[12px] text-[var(--ink-muted)]">{a.name}</span>}
                      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-[var(--ink-faint)]">
                        {a.starts_at && <span className="inline-flex items-center gap-1"><Ikon nama="kalender" className="h-3 w-3" />{rentang(a.starts_at, a.ends_at, en)}</span>}
                        {a.location && <span className="inline-flex items-center gap-1"><Ikon nama="pin" className="h-3 w-3" />{a.location}</span>}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {metode === "kirim" && (
            <div className="toko-sub grid grid-cols-2 gap-2.5">
              <Isian className="col-span-2" label={T.alamat} salah={salah.alamat}>
                <textarea rows={2} autoComplete="street-address" value={p.alamat} onChange={(e) => ubahP("alamat", e.target.value)} placeholder={T.alamatContoh} />
              </Isian>
              <Isian label={T.kota} salah={salah.kota}>
                <input autoComplete="address-level2" value={p.kota} onChange={(e) => ubahP("kota", e.target.value)} />
              </Isian>
              <Isian label={T.kodePos} salah={salah.kodePos}>
                <input inputMode="numeric" autoComplete="postal-code" maxLength={10} value={p.kodePos} onChange={(e) => ubahP("kodePos", e.target.value)} />
              </Isian>
            </div>
          )}
        </Langkah>

        <Langkah n={3} judul={T.penerima}>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Isian label={T.nama} salah={salah.nama}>
              <input autoComplete="name" value={p.nama} onChange={(e) => ubahP("nama", e.target.value)} />
            </Isian>
            <Isian label={T.telepon} salah={salah.telepon} bantu={salah.telepon ? T.teleponSalah : undefined}>
              <input type="tel" inputMode="tel" autoComplete="tel" value={p.telepon} onChange={(e) => ubahP("telepon", e.target.value)} placeholder="08…" />
            </Isian>
            <Isian className="sm:col-span-2" label={T.catatan} opsional={T.opsional}>
              <textarea rows={2} maxLength={1000} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder={T.catatanContoh} />
            </Isian>
          </div>
          {sesi.pengguna?.email && <p className="mt-2 text-[11.5px] text-[var(--ink-faint)]">{T.akunPembeli} {sesi.pengguna.email}</p>}
        </Langkah>
      </div>

      <aside className="toko-ringkas" aria-label={T.ringkasan}>
        <div className="toko-ringkas-rinci">
        <p className="eyebrow">{T.ringkasan}</p>
        <dl className="mt-2 flex flex-col gap-1.5 text-[13px]">
          <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">{T.subtotal} · {jumlah} {T.barang}</dt><dd className="tnum font-bold text-[var(--ink)]">{rupiah(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">{T.ongkir}</dt><dd className="font-bold text-[var(--ink)]">{metode === "ambil_di_event" ? T.gratis : metode === "kirim" ? T.dikonfirmasi : "—"}</dd></div>
        </dl>
        <div className="mt-2.5 flex items-baseline justify-between border-t border-[var(--line)] pt-2.5">
          <span className="text-[13px] font-bold text-[var(--ink)]">Total</span>
          <span className="tnum font-serif text-[24px] font-bold text-[var(--navy)]">{rupiah(subtotal)}</span>
        </div>
        </div>
        {catatanOngkir && <p className="toko-catatan-ongkir"><Ikon nama={metode === "kirim" ? "truk" : "pin"} className="mt-px h-3.5 w-3.5 shrink-0" />{catatanOngkir}</p>}
        {galat && <p role="alert" className="akun-galat mt-2.5"><Ikon nama="awas" className="mt-px h-4 w-4 shrink-0" /><span>{galat}</span></p>}
        <button type="button" className="tombol mt-3 w-full justify-between" disabled={sibuk || !baris.length} onClick={() => void bayar()} aria-busy={sibuk}>
          {sibuk ? T.membuat : `${T.bayar} ${rupiah(subtotal)}`}
          <span aria-hidden className="elektron">{sibuk ? <span className="akun-putar akun-putar-kecil" /> : <span>→</span>}</span>
        </button>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[var(--ink-faint)]"><Ikon nama="gembok" className="h-3 w-3" />{T.aman}</p>
      </aside>
    </div>
  );
}

/* ── Tahap bayar: Snap ditanam di panel ─────────────────────────────── */
function TahapBayar({ en, sesi, keStatus }: { en: boolean; sesi: SesiBayar; keStatus: (o: Pesanan, catatan?: string) => void }) {
  const T = teksCheckout(en);
  const [gagalMuat, setGagalMuat] = useState(false);
  const selesai = useRef(false);
  const pindah = useRef(keStatus);
  useEffect(() => {
    pindah.current = keStatus;
  });

  useEffect(() => {
    let hidup = true;
    const ke = (c?: string) => {
      if (selesai.current) return;
      selesai.current = true;
      pindah.current(sesi.order, c);
    };
    muatSnap()
      .then(() => {
        if (!hidup) return;
        try {
          tanamSnap(
            sesi.snap_token!,
            {
              embedId: "toko-snap",
              onSuccess: () => ke(),
              onPending: () => ke(),
              onError: () => ke(T.bayarGagal),
              onClose: () => ke(),
            },
            () => hidup && setGagalMuat(true),
          );
        } catch {
          if (hidup) setGagalMuat(true);
        }
      })
      .catch(() => hidup && setGagalMuat(true));
    return () => {
      hidup = false;
      sembunyikanSnap();
    };
  }, [sesi, T.bayarGagal]);

  return (
    <div className="toko-bayar">
      <div className="toko-bayar-kepala">
        <div>
          <p className="eyebrow">{T.pesanan} {sesi.order.code}</p>
          <p className="font-serif text-[20px] leading-tight text-[var(--ink)]">{T.selesaikan}</p>
        </div>
        <p className="tnum font-serif text-[22px] font-bold text-[var(--navy)]">{rupiah(sesi.order.total)}</p>
      </div>
      {gagalMuat ? (
        <Keadaan ikon="awas" judul={T.snapTakMuncul} ket={T.snapTakMunculKet}>
          {sesi.redirect_url && (
            <a href={sesi.redirect_url} target="_blank" rel="noreferrer" className="tombol mt-4 justify-between" onClick={() => keStatus(sesi.order)}>
              {T.bukaMidtrans}<span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
            </a>
          )}
        </Keadaan>
      ) : (
        <div id="toko-snap" className="toko-snap">
          <span className="akun-putar" aria-label={T.memuat} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-faint)]">
        <span>{T.tutupAman}</span>
        <button type="button" className="font-semibold text-[var(--teal)] underline underline-offset-2" onClick={() => keStatus(sesi.order)}>{T.lihatStatus}</button>
      </div>
    </div>
  );
}

/* ── Tahap status: pantau sampai lunas ──────────────────────────────── */
const LABEL_STATUS: Record<Pesanan["status"], [string, string, NamaIkon, string]> = {
  menunggu_bayar: ["Menunggu pembayaran", "Awaiting payment", "jam", "is-tunggu"],
  lunas: ["Lunas", "Paid", "centang", "is-lunas"],
  diproses: ["Diproses", "Processing", "kotak", "is-lunas"],
  dikirim: ["Dikirim", "Shipped", "truk", "is-lunas"],
  selesai: ["Selesai", "Completed", "centang", "is-lunas"],
  dibatalkan: ["Dibatalkan", "Cancelled", "silang", "is-mati"],
  kedaluwarsa: ["Kedaluwarsa", "Expired", "jam", "is-mati"],
};

function TahapStatus({ en, awal, catatan, keBayar, onKatalog }: { en: boolean; awal: Pesanan; catatan?: string; keBayar: (s: SesiBayar) => void; onKatalog: () => void }) {
  const T = teksCheckout(en);
  const [o, setO] = useState(awal);
  const [pantau, setPantau] = useState(awal.status === "menunggu_bayar");
  const [galat, setGalat] = useState<string | null>(catatan ?? null);
  const [sibuk, setSibuk] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  const muatUlang = useCallback(async () => {
    const j = await ambilPesanan(awal.id);
    if (j.data?.order) setO(j.data.order);
    return j.data?.order ?? null;
  }, [awal.id]);

  /* Pantau tiap 4 detik selama ±3 menit selagi menunggu bayar (webhook Midtrans biasanya < 1 menit). */
  useEffect(() => {
    if (!pantau) return;
    let n = 0;
    const id = window.setInterval(async () => {
      n += 1;
      const x = await muatUlang();
      if ((x && x.status !== "menunggu_bayar") || n >= 45) {
        setPantau(false);
        window.clearInterval(id);
      }
    }, 4000);
    const awal = window.setTimeout(() => void muatUlang(), 300);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(awal);
    };
  }, [pantau, muatUlang]);

  const bayar = async () => {
    setSibuk(true);
    setGalat(null);
    const j = await bayarLagi(o.id);
    setSibuk(false);
    if (j.ok && j.data?.snap_token) keBayar(j.data);
    else if (j.ok && j.data?.order) setO(j.data.order);
    else setGalat(pesanGalatToko(j, en));
  };

  const [labelId, labelEn, ikon, kelas] = LABEL_STATUS[o.status] ?? LABEL_STATUS.menunggu_bayar;
  const lunas = sudahLunas(o.status);
  const va = o.payment?.va_number;

  return (
    <div className="toko-status">
      <div className={`toko-status-sampul ${kelas}`}>
        <span className="toko-status-ikon"><Ikon nama={ikon} className="h-6 w-6" /></span>
        <div className="min-w-0">
          <p className="text-[12px] font-bold tracking-wide uppercase opacity-80">{T.pesanan} {o.code}</p>
          <p className="font-serif text-[22px] leading-tight">{lunas ? T.terimaKasih : en ? labelEn : labelId}</p>
          <p className="mt-0.5 text-[12.5px] opacity-85">{lunas ? T.lunasKet : o.status === "menunggu_bayar" ? T.tungguKet : T.matiKet}</p>
        </div>
      </div>

      {pantau && (
        <p className="mt-3 flex items-center gap-2 text-[12.5px] text-[var(--ink-muted)]" aria-live="polite">
          <span className="akun-putar akun-putar-kecil" aria-hidden /> {T.memeriksa}
        </p>
      )}
      {galat && <p role="alert" className="akun-galat mt-3"><Ikon nama="awas" className="mt-px h-4 w-4 shrink-0" /><span>{galat}</span></p>}

      {va && o.status === "menunggu_bayar" && (
        <div className="toko-va">
          <p className="text-[12px] font-bold text-[var(--ink-muted)]">{T.nomorVa}{o.payment.payment_type ? ` · ${o.payment.payment_type.replace(/_/g, " ").toUpperCase()}` : ""}</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="tnum text-[20px] font-bold tracking-wider text-[var(--navy)]">{va}</code>
            <button type="button" className="akun-ikon-tombol" aria-label={T.salin} onClick={() => void navigator.clipboard?.writeText(va).then(() => setTersalin(true))}>
              <Ikon nama={tersalin ? "centang" : "salin"} className="h-4 w-4" />
            </button>
          </div>
          {o.payment.expires_at && <p className="mt-1 text-[11.5px] text-[var(--ink-faint)]">{T.berlaku} {new Date(o.payment.expires_at).toLocaleString(en ? "en-GB" : "id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>}
        </div>
      )}

      <dl className="toko-rincian">
        <div><dt>Total</dt><dd className="tnum font-bold">{rupiah(o.total)}</dd></div>
        <div><dt>{T.caraTerima}</dt><dd>{o.delivery_method === "kirim" ? `${T.kirim} — ${[o.shipping_address, o.shipping_city, o.shipping_postal_code].filter(Boolean).join(", ")}` : `${T.ambil}${o.pickup_event ? ` — ${o.pickup_event.acronym ?? o.pickup_event.name ?? ""} ${o.pickup_event.year ?? ""}`.trimEnd() : ""}`}</dd></div>
        <div><dt>{T.penerima}</dt><dd>{o.recipient_name} · {o.recipient_phone}</dd></div>
        <div><dt>{T.barangLabel}</dt><dd>{o.items.map((b) => `${b.name}${b.size ? ` (${b.size})` : ""} ×${b.qty}`).join(", ")}</dd></div>
      </dl>
      {o.shipping_note && <p className="toko-catatan-ongkir mt-3"><Ikon nama={o.delivery_method === "kirim" ? "truk" : "pin"} className="mt-px h-3.5 w-3.5 shrink-0" />{o.shipping_note}</p>}

      <div className="mt-4 flex flex-col gap-2">
        {o.status === "menunggu_bayar" && o.can_pay && (
          <button type="button" className="tombol justify-between" disabled={sibuk} onClick={() => void bayar()}>
            {sibuk ? T.membuka : T.bayarSekarang}<span aria-hidden className="elektron"><span>→</span></span>
          </button>
        )}
        <a href={`${DASBOR}/shop/orders/${o.id}`} className="tombol tombol-garis justify-between">
          {T.pesananSaya}<span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
        </a>
        <button type="button" className="akun-kembali justify-center" onClick={onKatalog}>{T.belanjaLagi}</button>
      </div>
    </div>
  );
}

/* ── Potongan kecil ─────────────────────────────────────────────────── */
function Langkah({ n, judul, galat, children }: { n: number; judul: string; galat?: string; children: ReactNode }) {
  return (
    <section className="toko-langkah">
      <h3 className="toko-langkah-judul">
        <span className="toko-langkah-n tnum">{n}</span>
        {judul}
        {galat && <span className="ml-auto text-[12px] font-bold text-[var(--coral)]">{galat}</span>}
      </h3>
      {children}
    </section>
  );
}

function KartuCara({ aktif, ikon, judul, ket, lencana, mati, onPilih }: { aktif: boolean; ikon: NamaIkon; judul: string; ket: string; lencana: string; mati?: boolean; onPilih: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={aktif} disabled={mati} onClick={onPilih} className={`toko-cara-kartu ${aktif ? "is-aktif" : ""}`}>
      <span className="toko-cara-ikon"><Ikon nama={ikon} className="h-5 w-5" /></span>
      <span className="block text-[14px] font-bold text-[var(--ink)]">{judul}</span>
      <span className="mt-0.5 block text-[12px] leading-snug text-[var(--ink-muted)]">{ket}</span>
      <span className="toko-cara-lencana">{lencana}</span>
      <span aria-hidden className="toko-cara-centang"><Ikon nama="centang" className="h-3 w-3" /></span>
    </button>
  );
}

function Isian({ label, salah, bantu, opsional, className = "", children }: { label: string; salah?: boolean; bantu?: string; opsional?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="toko-label">
        {label}
        {opsional && <span className="font-normal text-[var(--ink-faint)]"> · {opsional}</span>}
      </span>
      <span className={`toko-isian ${salah ? "is-salah" : ""}`}>{children}</span>
      {bantu && <span className="mt-1 block text-[11.5px] text-[var(--coral)]">{bantu}</span>}
    </label>
  );
}

function Keadaan({ ikon, judul, ket, children }: { ikon: NamaIkon; judul: string; ket: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="akun-kosong-ikon"><Ikon nama={ikon} className="h-6 w-6" /></span>
      <p className="mt-3 font-serif text-[20px] text-[var(--ink)]">{judul}</p>
      <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-[var(--ink-muted)]">{ket}</p>
      {children}
    </div>
  );
}

function rentang(a: string, b: string | null, en: boolean) {
  const f = (iso: string, tahun: boolean) => new Date(iso).toLocaleDateString(en ? "en-GB" : "id-ID", { day: "numeric", month: "short", ...(tahun ? { year: "numeric" } : {}) });
  if (!b || b.slice(0, 10) === a.slice(0, 10)) return f(a, true);
  return `${f(a, false)} – ${f(b, true)}`;
}

function teksCheckout(en: boolean) {
  return en
    ? {
        alasanCheckout: "Sign in to check out", memuat: "Loading…", perluMasuk: "Sign in to check out", perluMasukKet: "Orders and payments are tied to your IYSA account.", masuk: "Sign in",
        siapkan: "The store is being prepared", siapkanKet: "Online checkout opens very soon. Meanwhile, order through the IYSA admin on WhatsApp — your cart is kept.", pesanWa: "Order via WhatsApp", kembali: "Back", keKeranjang: "Back to cart",
        tinjau: "Review items", ukuran: "Size", caraTerima: "Delivery", pilihCara: "Choose one", ambil: "Pick up at an event", ambilKet: "Collect it at an upcoming IYSA event.", ambilKosong: "No upcoming event to pick up at.",
        gratis: "Free", kirim: "Ship to address", kirimKet: "Delivered to your address anywhere.", ongkirTerpisah: "Shipping billed separately",
        pilihAcara: "Pick-up event", alamat: "Address", alamatContoh: "Street, number, district", kota: "City", kodePos: "Postal code",
        penerima: "Recipient", nama: "Full name", telepon: "Phone / WhatsApp", teleponSalah: "Use digits, e.g. 0812 3456 7890.", catatan: "Notes", opsional: "optional", catatanContoh: "E.g. name to print, preferred pick-up time",
        akunPembeli: "Ordering as", ringkasan: "Summary", subtotal: "Subtotal", barang: "items", ongkir: "Shipping", dikonfirmasi: "Confirmed by admin",
        lengkapi: "Complete the highlighted fields first.", bayar: "Pay", membuat: "Creating order…", aman: "Secure payment via Midtrans (virtual account)",
        snapGagal: "Your order is saved, but the payment page didn't open. Press Pay to try again.",
        pesanan: "Order", selesaikan: "Complete your payment", snapTakMuncul: "The payment panel didn't load", snapTakMunculKet: "A browser extension or network may be blocking Midtrans. Open the payment page in a new tab instead.", bukaMidtrans: "Open Midtrans payment page",
        tutupAman: "Closing this doesn't cancel your order.", lihatStatus: "See order status", bayarGagal: "The payment didn't go through. You can try again.",
        terimaKasih: "Thank you — payment received", lunasKet: "We'll prepare your order. Track it under My orders.", tungguKet: "Pay to the virtual account below. This page updates automatically.", matiKet: "This order can't be paid anymore. Place a new order if you still want the items.",
        memeriksa: "Checking payment status…", nomorVa: "Virtual account number", salin: "Copy", berlaku: "Valid until", barangLabel: "Items",
        bayarSekarang: "Pay now", membuka: "Opening…", pesananSaya: "My orders (dashboard)", belanjaLagi: "Continue shopping",
      }
    : {
        alasanCheckout: "Masuk dulu untuk checkout", memuat: "Memuat…", perluMasuk: "Masuk untuk checkout", perluMasukKet: "Pesanan dan pembayaran tercatat di akun IYSA Anda.", masuk: "Masuk",
        siapkan: "Toko sedang disiapkan", siapkanKet: "Checkout online segera dibuka. Sementara itu, pesan lewat admin IYSA di WhatsApp — keranjang Anda tetap tersimpan.", pesanWa: "Pesan via WhatsApp", kembali: "Kembali", keKeranjang: "Kembali ke keranjang",
        tinjau: "Tinjau barang", ukuran: "Ukuran", caraTerima: "Cara terima", pilihCara: "Pilih salah satu", ambil: "Ambil di event", ambilKet: "Diambil di acara IYSA berikutnya.", ambilKosong: "Belum ada acara untuk pengambilan.",
        gratis: "Gratis", kirim: "Kirim ke alamat", kirimKet: "Dikirim ke alamat Anda.", ongkirTerpisah: "Ongkir ditagih terpisah",
        pilihAcara: "Acara pengambilan", alamat: "Alamat", alamatContoh: "Jalan, nomor, kecamatan", kota: "Kota/kabupaten", kodePos: "Kode pos",
        penerima: "Penerima", nama: "Nama lengkap", telepon: "Telepon / WhatsApp", teleponSalah: "Pakai angka, mis. 0812 3456 7890.", catatan: "Catatan", opsional: "opsional", catatanContoh: "Mis. waktu ambil yang diinginkan",
        akunPembeli: "Dipesan dengan akun", ringkasan: "Ringkasan", subtotal: "Subtotal", barang: "barang", ongkir: "Ongkir", dikonfirmasi: "Dikonfirmasi admin",
        lengkapi: "Lengkapi isian yang ditandai dulu.", bayar: "Bayar", membuat: "Membuat pesanan…", aman: "Pembayaran aman lewat Midtrans (virtual account)",
        snapGagal: "Pesanan tersimpan, tapi halaman bayar gagal dibuka. Tekan Bayar untuk mencoba lagi.",
        pesanan: "Pesanan", selesaikan: "Selesaikan pembayaran", snapTakMuncul: "Panel pembayaran tidak muncul", snapTakMunculKet: "Ekstensi peramban atau jaringan mungkin memblokir Midtrans. Buka halaman bayar di tab baru.", bukaMidtrans: "Buka halaman bayar Midtrans",
        tutupAman: "Menutup ini tidak membatalkan pesanan.", lihatStatus: "Lihat status pesanan", bayarGagal: "Pembayaran belum berhasil. Anda bisa mencoba lagi.",
        terimaKasih: "Terima kasih — pembayaran diterima", lunasKet: "Pesanan segera kami siapkan. Pantau di Pesanan saya.", tungguKet: "Bayar ke virtual account di bawah. Halaman ini memperbarui sendiri.", matiKet: "Pesanan ini tidak bisa dibayar lagi. Buat pesanan baru bila masih ingin.",
        memeriksa: "Memeriksa status pembayaran…", nomorVa: "Nomor virtual account", salin: "Salin", berlaku: "Berlaku sampai", barangLabel: "Barang",
        bayarSekarang: "Bayar sekarang", membuka: "Membuka…", pesananSaya: "Pesanan saya (dasbor)", belanjaLagi: "Lanjut belanja",
      };
}
