import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Playfair_Display } from "next/font/google";
import { I18nProvider } from "@/i18n/provider";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

// Playfair Display (headlines), IBM Plex Sans (interface), IBM Plex Mono (times, distances, route data) – all SIL OFL.
const serif = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plexmono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "On The Rail – Demo", template: "%s · On The Rail (demo)" },
  description: "On The Rail Ultimate – en interaktiv visningsdemo: upptäck, planera och res genom Europa med tåg, tillsammans.",
  icons: { icon: "/favicon.png", apple: "/icons/apple-touch-icon.png" },
  // A showcase demo: keep it out of search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#F6F1E7", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <I18nProvider>
          <AppShell>{children}</AppShell>
        </I18nProvider>
      </body>
    </html>
  );
}
