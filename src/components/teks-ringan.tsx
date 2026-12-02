import type { ReactNode } from "react";

/**
 * Markdown RINGAN untuk balasan live chat (2026-12-02): paragraf, daftar
 * ("- ", "• ", "1. "), **tebal** / *tebal* (gaya WhatsApp), tautan
 * [teks](url) dan URL telanjang. Dirender sebagai elemen React — TIDAK ada
 * `dangerouslySetInnerHTML`, jadi teks dari AI/staf tidak bisa menyisipkan
 * HTML. Tautan hanya http(s), mailto, wa.me, atau jalur internal "/…".
 */
const POLA = /(\[[^\]\n]{1,120}\]\((?:https?:\/\/|mailto:|\/)[^\s)]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g;

function aman(url: string): string | null {
  if (/^(https?:\/\/|mailto:)/i.test(url)) return url;
  if (/^\/(?!\/)/.test(url)) return url;
  return null;
}

function Tautan({ href, children }: { href: string; children: ReactNode }) {
  const luar = /^https?:\/\//i.test(href) && !/^https?:\/\/(www\.)?iysa\.or\.id/i.test(href);
  return (
    <a href={href} className="obrolan-tautan" {...(luar ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

function sebaris(teks: string, kunci: string): ReactNode[] {
  const hasil: ReactNode[] = [];
  let i = 0;
  for (const m of teks.matchAll(POLA)) {
    const t = m[0];
    if (m.index! > i) hasil.push(teks.slice(i, m.index));
    const k = `${kunci}-${m.index}`;
    if (t.startsWith("[")) {
      const [, label, url] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t) ?? [];
      const href = url ? aman(url) : null;
      hasil.push(href ? <Tautan key={k} href={href}>{label}</Tautan> : t);
    } else if (t.startsWith("**")) hasil.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("*")) hasil.push(<strong key={k}>{t.slice(1, -1)}</strong>);
    else hasil.push(<Tautan key={k} href={t}>{t.replace(/^https?:\/\//, "")}</Tautan>);
    i = m.index! + t.length;
  }
  if (i < teks.length) hasil.push(teks.slice(i));
  return hasil;
}

const BUTIR = /^\s*([-•*]|\d+[.)])\s+/;

/** Baris berurutan dikelompokkan: butir daftar jadi <ul>/<ol>, sisanya paragraf. */
export function TeksRingan({ teks }: { teks: string }) {
  const keluar: ReactNode[] = [];
  const blok = teks.replace(/\r\n?/g, "\n").trim().split(/\n{2,}/);
  blok.forEach((b, bi) => {
    let teksBaris: string[] = [];
    let daftar: string[] = [];
    let bernomor = false;
    const tutupTeks = (n: number) => {
      if (!teksBaris.length) return;
      const salin = teksBaris;
      keluar.push(<p key={`p${bi}-${n}`}>{salin.map((x, i) => <span key={i}>{i > 0 && <br />}{sebaris(x, `${bi}-${n}-${i}`)}</span>)}</p>);
      teksBaris = [];
    };
    const tutupDaftar = (n: number) => {
      if (!daftar.length) return;
      const isi = daftar.map((x, i) => <li key={i}>{sebaris(x.replace(BUTIR, ""), `${bi}-${n}-${i}`)}</li>);
      keluar.push(bernomor ? <ol key={`l${bi}-${n}`}>{isi}</ol> : <ul key={`l${bi}-${n}`}>{isi}</ul>);
      daftar = [];
    };
    b.split("\n").forEach((x, n) => {
      if (BUTIR.test(x)) {
        tutupTeks(n);
        if (!daftar.length) bernomor = /^\s*\d/.test(x);
        daftar.push(x);
      } else {
        tutupDaftar(n);
        teksBaris.push(x);
      }
    });
    tutupTeks(-1);
    tutupDaftar(-1);
  });
  return <>{keluar}</>;
}
