import type { Metadata } from "next";
import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

const SITE_URL = "https://ecupfish-admin.vercel.app";
const SITE_TITLE = "eCupFish | Marketplace & Lelang Ikan Cupang Hias Indonesia";
const SITE_DESCRIPTION =
  "eCupFish adalah platform jual beli dan lelang live ikan cupang hias langsung dari pembudidaya. Dilengkapi deteksi grade AI, pembayaran aman Midtrans, Garansi DOA 24 jam, dan aplikasi Android resmi.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | eCupFish",
  },
  description: SITE_DESCRIPTION,
  applicationName: "eCupFish",
  keywords: [
    "eCupFish",
    "ecupfish",
    "ikan cupang",
    "jual ikan cupang",
    "lelang ikan cupang",
    "marketplace ikan cupang",
    "aplikasi ikan cupang",
    "eCupFish Betta Farm",
  ],
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.png",
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "eCupFish",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "Logo eCupFish",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className={`${jakarta.variable} font-sans`}>{children}</body>
    </html>
  );
}
