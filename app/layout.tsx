// Layout akar Next.js yang memuat metadata aplikasi, font global, dan stylesheet utama.
import type { Metadata } from "next";
import { Onest, JetBrains_Mono } from "next/font/google";
import "./globals.css";

/* Load Onest (UI/display) and JetBrains Mono (codes/IMEI) via next/font for zero layout shift. */
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bostom Gadai — Gadai Cepat & Aman",
  description:
    "Solusi dana tunai untuk kebutuhan mendesak. Proses taksiran transparan dan barang tersimpan aman di outlet pilihan Anda.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${onest.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        {/* Loaded via stylesheet because Material Symbols variable axes are not bundled by next/font/google. */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-surface text-on-surface font-body antialiased">
        {children}
      </body>
    </html>
  );
}
