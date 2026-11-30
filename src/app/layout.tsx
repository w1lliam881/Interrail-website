import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { I18nProvider } from "@/i18n/provider";
import { AuthProvider } from "@/features/auth/provider";
import { Pwa } from "@/components/layout/pwa";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-fraunces", display: "swap", axes: ["opsz"] });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "On The Rail – planera din Interrail-resa", template: "%s · On The Rail" },
  description: "Planera din Interrail-resa genom Europa: rutt, karta och resplan på ett ställe.",
  icons: { icon: "/favicon.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "On The Rail", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#14201A" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <I18nProvider>
          <AuthProvider>
            {children}
            <Pwa />
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
