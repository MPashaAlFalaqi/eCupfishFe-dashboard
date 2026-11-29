import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/download"],
      disallow: [
        "/dashboard",
        "/stok",
        "/pesanan",
        "/pengiriman",
        "/lelang",
        "/chat",
        "/klaim",
        "/laporan",
        "/pembayaran",
        "/pengaturan",
        "/aktivitas-login",
        "/notifikasi",
        "/invoice",
        "/label",
        "/login",
        "/register",
        "/lupa-sandi",
      ],
    },
    sitemap: "https://ecupfish-admin.vercel.app/sitemap.xml",
  };
}
