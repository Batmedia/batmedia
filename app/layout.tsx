import type { Metadata } from "next";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import "./kit.css";

const sans = Inter_Tight({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--sans" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--serif" });

export const metadata: Metadata = {
  title: "Brand Kit — Bat Media",
  description: "Answer a few questions and get a complete, practical brand guideline in about a minute.",
  icons: { icon: "/assets/bat.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <header className="k-nav">
          <a href="/" aria-label="Bat Media home"><img src="/assets/wordmark.png" alt="Bat Media" /></a>
          <nav><a href="/#work">Work</a><a href="/brand-kit">Brand Kit</a><a href="/#contact">Contact</a></nav>
        </header>
        {children}
        <footer className="k-foot"><span>© {new Date().getFullYear()} Bat Media</span><a href="/">batmedia.ae</a></footer>
      </body>
    </html>
  );
}
