import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Playfair_Display } from "next/font/google";
import { I18nProvider } from "@/i18n/provider";
import { AuthProvider } from "@/features/auth/provider";
import { Motion } from "@/components/layout/motion";
import { Pwa } from "@/components/layout/pwa";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { themeScript } from "@/features/theme/store";

// Playfair Display (headlines), IBM Plex Sans (interface), IBM Plex Mono (times, distances, route data) – all SIL OFL.
const serif = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plexmono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "On The Rail – planera din Interrail-resa", template: "%s · On The Rail" },
  description: "Planera din Interrail-resa genom Europa: välj pass, få en rundresa med hemresa, resdagar, karta och uppskattad budget.",
  openGraph: { siteName: "On The Rail", locale: "sv_SE", type: "website" },
  icons: { icon: "/favicon.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "On The Rail", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#F5F0E7", colorScheme: "light dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={`${serif.variable} ${sans.variable} ${mono.variable}`} data-theme="light" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint (light / dark / automatic). */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <I18nProvider>
          <AuthProvider>
            <Motion>
              {children}
              <Pwa />
            </Motion>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
