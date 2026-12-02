"use client";

import { Elektron } from "./elektron";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { org, primaryWhatsapp } from "@/content/org";
import { BATAS, TOPIK, cariTopik, polaSurel, polaTelepon, type Topik } from "@/content/kontak-topik";

/**
 * Formulir kontak (dirombak 2026-12-02).
 *
 *  - TOPIK dulu (kapsul radio): topik menentukan isian tambahan — ajang &
 *    tim untuk urusan peserta, institusi wajib untuk kerja sama. Topik awal
 *    bisa dari URL (`/contact?topic=payment`, dipakai tautan "Tanya admin
 *    soal ini" di FAQ).
 *  - Validasi di peramban dengan pesan per isian (aria-invalid +
 *    aria-describedby); galat dari server (`fields`) ditandai di isian yang sama.
 *  - Kirim GANDA dicegah dua lapis: tombol mati selama mengirim DAN kunci ref
 *    (klik cepat dua kali sebelum React merender ulang tetap satu permintaan).
 *  - Gagal kirim TIDAK mengosongkan formulir, dan menawarkan WhatsApp/surel
 *    berisi pesan yang sama — pesan pengunjung tidak hilang.
 *  - `lama` (ms sejak formulir tampil) + kolom jebakan `website` → server
 *    membuang kiriman bot (lihat api/contact/route.ts).
 */

type Keadaan = "diam" | "mengirim" | "terkirim" | "galat";
type Isian = "topic" | "name" | "email" | "phone" | "institution" | "event" | "team" | "subject" | "message";
type Nilai = Record<Isian, string>;
type Pintasan = Partial<Record<Topik, { jumlah: number; href: string }>>;

const KOSONG: Nilai = { topic: "", name: "", email: "", phone: "", institution: "", event: "", team: "", subject: "", message: "" };

const kelasIsian =
  "isian kontak-isian w-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-faint)] disabled:opacity-60 sm:text-[15.5px]";

export function ContactForm({ pintasan = {} }: { pintasan?: Pintasan }) {
  const t = useTranslations("contact");
  const en = useLocale() === "en";
  const [nilai, setNilai] = useState<Nilai>(KOSONG);
  const [salah, setSalah] = useState<Partial<Record<Isian, string>>>({});
  const [keadaan, setKeadaan] = useState<Keadaan>("diam");
  const [galat, setGalat] = useState<"umum" | "laju" | "isian">("umum");
  const [surelTerkirim, setSurelTerkirim] = useState("");
  const kunci = useRef(false);
  const dibuka = useRef(0);
  const formulir = useRef<HTMLFormElement>(null);
  const judulHasil = useRef<HTMLHeadingElement>(null);

  /* Topik awal dari ?topic= — dibaca setelah pasang supaya halaman tetap statis. */
  useEffect(() => {
    dibuka.current = performance.now();
    const awal = new URLSearchParams(window.location.search).get("topic");
    if (awal && cariTopik(awal)) setNilai((n) => (n.topic ? n : { ...n, topic: awal }));
  }, []);

  useEffect(() => {
    if (keadaan === "terkirim" || keadaan === "galat") judulHasil.current?.focus();
  }, [keadaan]);

  const topik = cariTopik(nilai.topic);
  const sibuk = keadaan === "mengirim";

  function ubah(k: Isian, v: string) {
    setNilai((n) => ({ ...n, [k]: v }));
    if (salah[k]) setSalah((s) => ({ ...s, [k]: undefined }));
    if (keadaan === "galat") setKeadaan("diam");
  }

  function periksa(n: Nilai) {
    const s: Partial<Record<Isian, string>> = {};
    const tp = cariTopik(n.topic);
    if (!tp) s.topic = t("required");
    if (!n.name.trim()) s.name = t("required");
    if (!n.email.trim()) s.email = t("required");
    else if (!polaSurel.test(n.email.trim())) s.email = t("invalidEmail");
    if (n.phone.trim() && !polaTelepon.test(n.phone.trim())) s.phone = t("invalidPhone");
    if (tp?.ajang && !n.event.trim()) s.event = t("required");
    if (tp?.lembaga && !n.institution.trim()) s.institution = t("required");
    if (n.message.trim().length < BATAS.pesanMin || (n.message.match(/https?:\/\//gi) ?? []).length > 4) s.message = t("invalidMessage");
    return s;
  }

  function fokusPertama(s: Partial<Record<Isian, string>>) {
    const urutan: Isian[] = ["topic", "name", "email", "phone", "institution", "event", "team", "subject", "message"];
    const k = urutan.find((x) => s[x]);
    if (!k) return;
    const el = formulir.current?.querySelector<HTMLElement>(k === "topic" ? "input[name=topic]" : `[name=${k}]`);
    el?.focus();
  }

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (kunci.current) return;
    const s = periksa(nilai);
    if (Object.keys(s).length) {
      setSalah(s);
      fokusPertama(s);
      return;
    }
    kunci.current = true;
    setKeadaan("mengirim");
    const jebakan = (formulir.current?.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    const tp = cariTopik(nilai.topic)!;
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: nilai.topic,
          name: nilai.name,
          email: nilai.email,
          phone: nilai.phone,
          institution: nilai.institution,
          event: tp.ajang ? nilai.event : "",
          team: tp.ajang ? nilai.team : "",
          subject: nilai.subject,
          message: nilai.message,
          website: jebakan,
          lama: Math.round(performance.now() - dibuka.current),
          locale: en ? "en" : "id",
        }),
      });
      if (res.ok) {
        setSurelTerkirim(nilai.email.trim());
        setNilai(KOSONG);
        setKeadaan("terkirim");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { fields?: string[] };
      if (res.status === 400 && data.fields?.length) {
        const s: Partial<Record<Isian, string>> = {};
        for (const f of data.fields) {
          const k = f as Isian;
          s[k] = k === "email" ? t("invalidEmail") : k === "phone" ? t("invalidPhone") : k === "message" ? t("invalidMessage") : t("required");
        }
        setSalah(s);
        setGalat("isian");
        fokusPertama(s);
      } else {
        setGalat(res.status === 429 ? "laju" : "umum");
      }
      setKeadaan("galat");
    } catch {
      setGalat("umum");
      setKeadaan("galat");
    } finally {
      kunci.current = false;
    }
  }

  /* Pesan yang sama, siap dikirim lewat jalur lain bila server gagal. */
  const kepala = [
    topik ? `[${topik.label[en ? "en" : "id"]}]` : "",
    nilai.event ? `${t("event")}: ${nilai.event}` : "",
    nilai.team ? `${t("team")}: ${nilai.team}` : "",
    nilai.institution ? `${t("institution")}: ${nilai.institution}` : "",
  ].filter(Boolean);
  const ringkas = [...kepala, "", nilai.message, "", `— ${nilai.name}${nilai.phone ? ` · ${nilai.phone}` : ""}`].join("\n");
  const hrefWa = `https://wa.me/${primaryWhatsapp.number.replace(/\D/g, "")}?text=${encodeURIComponent(ringkas)}`;
  const hrefSurel = `mailto:${org.email}?subject=${encodeURIComponent(nilai.subject || topik?.label[en ? "en" : "id"] || "IYSA")}&body=${encodeURIComponent(ringkas)}`;

  if (keadaan === "terkirim") {
    return (
      <div className="kontak-hasil kontak-hasil-ok" role="status">
        <span aria-hidden className="kontak-hasil-ikon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
        <h3 ref={judulHasil} tabIndex={-1} className="font-serif text-[24px] text-[var(--ink)] outline-none">{t("sentTitle")}</h3>
        <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
          {t("sentBody", { email: surelTerkirim })}
        </p>
        <button
          type="button"
          className="tombol tombol-kecil tombol-garis mt-6"
          onClick={() => {
            dibuka.current = performance.now();
            setKeadaan("diam");
          }}
        >
          {t("sendAnother")}
          <Elektron />
        </button>
      </div>
    );
  }

  const galatId = (k: Isian) => (salah[k] ? `kontak-${k}-galat` : undefined);
  const pesan = (k: Isian) =>
    salah[k] ? (
      <p id={`kontak-${k}-galat`} className="kontak-galat-isian">
        {salah[k]}
      </p>
    ) : null;
  const label = (k: Isian, teks: string, opsional?: boolean) => (
    <label htmlFor={`kontak-${k}`} className="kontak-label">
      {teks}
      {opsional && <span className="kontak-opsional">{t("optional")}</span>}
    </label>
  );
  const pintasanTopik = topik ? pintasan[topik.nilai] : undefined;

  return (
    <form ref={formulir} onSubmit={kirim} noValidate className="flex flex-col gap-6" aria-busy={sibuk}>
      {/* 1 — topik */}
      <fieldset aria-describedby={galatId("topic")} disabled={sibuk}>
        <legend className="kontak-label mb-3">{t("topicLegend")}</legend>
        <div className="kontak-topik" data-salah={salah.topic ? "" : undefined}>
          {TOPIK.map((tp) => (
            <label key={tp.nilai} className="kontak-topik-pil">
              <input
                type="radio"
                name="topic"
                value={tp.nilai}
                checked={nilai.topic === tp.nilai}
                onChange={() => ubah("topic", tp.nilai)}
                className="sr-only"
              />
              <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d={tp.ikon} />
              </svg>
              <span>{tp.label[en ? "en" : "id"]}</span>
            </label>
          ))}
        </div>
        {pesan("topic")}
        {pintasanTopik && pintasanTopik.jumlah > 0 && (
          <p className="kontak-pintasan">
            <span aria-hidden className="titik-elektron text-[var(--teal)]" />
            <span>
              {t("faqShortcut", { count: pintasanTopik.jumlah })} · <Link href={pintasanTopik.href} className="font-semibold text-[var(--teal)] underline decoration-1 underline-offset-2">{t("faqTitle")}</Link>
            </span>
          </p>
        )}
      </fieldset>

      {/* 2 — identitas */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          {label("name", t("name"))}
          <input id="kontak-name" name="name" value={nilai.name} onChange={(e) => ubah("name", e.target.value)} maxLength={BATAS.nama} autoComplete="name" placeholder={t("namePlaceholder")} disabled={sibuk} aria-invalid={!!salah.name || undefined} aria-describedby={galatId("name")} className={kelasIsian} />
          {pesan("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("email", t("email"))}
          <input id="kontak-email" name="email" type="email" inputMode="email" value={nilai.email} onChange={(e) => ubah("email", e.target.value)} maxLength={BATAS.surel} autoComplete="email" placeholder={t("emailPlaceholder")} disabled={sibuk} aria-invalid={!!salah.email || undefined} aria-describedby={galatId("email")} className={kelasIsian} />
          {pesan("email")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("phone", t("phone"), true)}
          <input id="kontak-phone" name="phone" type="tel" inputMode="tel" value={nilai.phone} onChange={(e) => ubah("phone", e.target.value)} maxLength={BATAS.telepon} autoComplete="tel" placeholder={t("phonePlaceholder")} disabled={sibuk} aria-invalid={!!salah.phone || undefined} aria-describedby={galatId("phone")} className={kelasIsian} />
          {pesan("phone")}
        </div>
        <div className="flex flex-col gap-1.5">
          {label("institution", t("institution"), !topik?.lembaga)}
          <input id="kontak-institution" name="institution" value={nilai.institution} onChange={(e) => ubah("institution", e.target.value)} maxLength={BATAS.lembaga} autoComplete="organization" placeholder={t("institutionPlaceholder")} disabled={sibuk} aria-invalid={!!salah.institution || undefined} aria-describedby={galatId("institution")} className={kelasIsian} />
          {pesan("institution")}
        </div>
      </div>

      {/* 3 — isian khusus urusan peserta */}
      {topik?.ajang && (
        <div className="kontak-khusus grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            {label("event", t("event"))}
            <input id="kontak-event" name="event" value={nilai.event} onChange={(e) => ubah("event", e.target.value)} maxLength={BATAS.ajang} placeholder={t("eventPlaceholder")} disabled={sibuk} aria-invalid={!!salah.event || undefined} aria-describedby={salah.event ? "kontak-event-galat" : "kontak-event-ket"} className={kelasIsian} />
            {salah.event ? pesan("event") : <p id="kontak-event-ket" className="text-[12.5px] text-[var(--ink-faint)]">{t("eventHint")}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            {label("team", t("team"), true)}
            <input id="kontak-team" name="team" value={nilai.team} onChange={(e) => ubah("team", e.target.value)} maxLength={BATAS.tim} placeholder={t("teamPlaceholder")} disabled={sibuk} className={kelasIsian} />
          </div>
        </div>
      )}

      {/* 4 — pesan */}
      <div className="flex flex-col gap-1.5">
        {label("subject", t("subject"), true)}
        <input id="kontak-subject" name="subject" value={nilai.subject} onChange={(e) => ubah("subject", e.target.value)} maxLength={BATAS.perihal} placeholder={t("subjectPlaceholder")} disabled={sibuk} className={kelasIsian} />
      </div>
      <div className="flex flex-col gap-1.5">
        {label("message", t("message"))}
        <textarea id="kontak-message" name="message" value={nilai.message} onChange={(e) => ubah("message", e.target.value)} rows={6} maxLength={BATAS.pesan} placeholder={t("messagePlaceholder")} disabled={sibuk} aria-invalid={!!salah.message || undefined} aria-describedby={["kontak-message-hitung", galatId("message")].filter(Boolean).join(" ")} className={`${kelasIsian} resize-y`} />
        <div className="flex items-start justify-between gap-3">
          {pesan("message")}
          <p id="kontak-message-hitung" className="tnum ml-auto text-[12px] text-[var(--ink-faint)]">
            {nilai.message.length}/{BATAS.pesan}
          </p>
        </div>
      </div>

      {/* Kolom jebakan: tak terlihat manusia, diisi sebagian besar bot. */}
      <div aria-hidden className="kontak-jebakan">
        <label htmlFor="kontak-website">Website</label>
        <input id="kontak-website" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {keadaan === "galat" && (
        <div className="kontak-hasil kontak-hasil-galat" role="alert">
          <h3 ref={judulHasil} tabIndex={-1} className="font-serif text-[19px] text-[var(--ink)] outline-none">{t("errorTitle")}</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-muted)]">
            {galat === "laju" ? t("errorRate") : galat === "isian" ? t("errorFields") : t("errorBody")}
          </p>
          {galat !== "isian" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={hrefWa} target="_blank" rel="noreferrer" className="tombol tombol-kecil">
                {t("viaWa")}
                <Elektron keLuar />
              </a>
              <a href={hrefSurel} className="tombol tombol-kecil tombol-garis">
                {t("viaEmail")}
                <Elektron keLuar />
              </a>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={sibuk} className="tombol tombol-koral kontak-kirim disabled:opacity-70">
          {sibuk && <span aria-hidden className="kontak-putar" />}
          {sibuk ? t("sending") : t("send")}
          <Elektron />
        </button>
      </div>
    </form>
  );
}
