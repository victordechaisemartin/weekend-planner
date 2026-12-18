import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Bagel_Fat_One, Nunito } from "next/font/google";
import "./globals.css";
import DemoBanner from "@/components/demo/DemoBanner";
import SessionGate from "@/components/SessionGate";
import BottomNav from "@/components/layout/BottomNav";
import { weekend } from "@/weekend.config";

const lilitaOne = localFont({
  src: "./fonts/LilitaOne.woff2",
  weight: "400",
  variable: "--font-lilita",
});

const bagelFatOne = Bagel_Fat_One({ weight: "400", variable: "--font-bagel", subsets: ["latin"] });
const nunito = Nunito({ weight: ["600", "800"], variable: "--font-nunito", subsets: ["latin"] });

const title = `${weekend.name} ${weekend.emoji}`;

export const metadata: Metadata = {
  title,
  description: weekend.tagline,
  icons: { apple: "/icon-192.png" },
  appleWebApp: { statusBarStyle: "default", title },
};

export const viewport: Viewport = { themeColor: "#F4A7B9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={weekend.language} className={`${lilitaOne.variable} ${bagelFatOne.variable} ${nunito.variable}`}>
      <body className="antialiased bg-sky text-ink font-body">
        <SessionGate />
        <DemoBanner />
        <main className="max-w-lg mx-auto min-h-screen pb-16">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
