import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
export const metadata = {
  title: "eCupFish — Aplikasi & Portal Pembudidaya Ikan Cupang",
  description:
    "Platform jual beli, lelang live real-time, dan portal pembudidaya ikan cupang hias dengan pembayaran aman dan garansi DOA 24 jam.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id" className="scroll-smooth"><body className={`${jakarta.variable} font-sans`}>{children}</body></html>;
}
