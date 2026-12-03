import type { ReactNode } from "react";
import { Source_Serif_4, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "../situs.css";

/** Layout akar sendiri: situs afiliasi tidak memakai kepala/kaki/tema situs IYSA. */
const display = Source_Serif_4({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-display" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export default function SitusLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
