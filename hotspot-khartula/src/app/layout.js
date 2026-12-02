import { Suspense } from "react";
import { Geist_Mono, Inter, Playfair_Display } from "next/font/google";
import CacheRegistrar from "@/components/pwa/CacheRegistrar";
import RouteTransitionLoader from "@/components/ui/RouteTransitionLoader";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

function resolveSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata = {
  metadataBase: resolveSiteUrl(),
  title: {
    default: "HotMap | SIPKARHUTLA — Sistem Informasi Karhutla",
    template: "%s | HotMap",
  },
  description:
    "Pantau titik karhutla di seluruh wilayah, dari laporan warga sampai penanganan selesai.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "HotMap — SIPKARHUTLA",
    title: "HotMap | SIPKARHUTLA — Sistem Informasi Karhutla",
    description:
      "Pantau titik karhutla di seluruh wilayah, dari laporan warga sampai penanganan selesai.",
  },
  twitter: {
    card: "summary_large_image",
    title: "HotMap | SIPKARHUTLA — Sistem Informasi Karhutla",
    description:
      "Pantau titik karhutla di seluruh wilayah, dari laporan warga sampai penanganan selesai.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${playfairDisplay.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#2C3325] font-sans">
        <CacheRegistrar />
        <Suspense fallback={null}>
          <RouteTransitionLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
