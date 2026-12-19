import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import DemoBanner from "@/components/demo/DemoBanner";
import SessionGate from "@/components/SessionGate";
import BottomNav from "@/components/layout/BottomNav";
import Blobs from "@/components/ui/Blobs";
import Marquee from "@/components/ui/Marquee";
import { weekend } from "@/weekend.config";
import { locale } from "@/lib/i18n";
import { formatDate } from "@/lib/weekend";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  axes: ["wdth"],
});

const title = `${weekend.name} ${weekend.emoji}`;

export const metadata: Metadata = {
  title,
  description: weekend.tagline,
  icons: { apple: "/icon-192.png" },
  appleWebApp: { statusBarStyle: "default", title },
};

export const viewport: Viewport = { themeColor: "#EE5427" };

const marqueeItems = [
  weekend.name,
  formatDate({ ...weekend, startsAt: weekend.startsAt }, locale),
  weekend.place.name,
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={weekend.language} className={archivo.variable}>
      <body className="antialiased bg-blush text-ink">
        <Blobs />
        <div className="relative z-10 max-w-lg mx-auto flex flex-col min-h-screen">
          <SessionGate />
          <DemoBanner />
          <Marquee items={marqueeItems} />
          <main className="flex-1 pb-16">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
