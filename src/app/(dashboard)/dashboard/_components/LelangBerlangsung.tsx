"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Gavel } from "lucide-react";
import { Card, Pill, Button } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { bidTertinggi, rp, hms } from "@/lib/format";

export default function LelangBerlangsung() {
  const { sesi } = useDashboardData();
  const liveSesi = sesi.find((s) => s.status === "Live");
  const [sisa, setSisa] = useState(liveSesi?.sisaDetik || 0);

  useEffect(() => {
    if (liveSesi) setSisa(liveSesi.sisaDetik);
  }, [liveSesi]);

  useEffect(() => {
    const t = setInterval(() => setSisa((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  if (!liveSesi) {
    return (
      <Card className="flex flex-col justify-between">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-primary-900">Lelang Berlangsung</h3>
          <Pill tone="gray">Belum ada live</Pill>
        </div>
        <div className="flex h-32 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary-900 to-primary-950 p-4 text-center">
          <Gavel size={24} className="text-secondary-400 mb-1" />
          <p className="text-sm font-semibold text-white">Belum ada sesi lelang aktif</p>
          <p className="text-xs text-primary-300">Buka lelang sekarang dari stok ikan Anda</p>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-primary-50 pt-2">
          <span className="text-xs text-primary-500">Mulai lelang cupang</span>
          <Link href="/lelang">
            <Button variant="gold" className="!px-3 !py-1 !text-xs">
              + Buka Lelang
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const hargaTertinggi = bidTertinggi(liveSesi);

  return (
    <Card className="flex flex-col justify-between">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-primary-900">Lelang Berlangsung</h3>
        <Pill tone="gold">Live</Pill>
      </div>

      <Link href={`/lelang/sesi/${liveSesi.id}`} className="block group">
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-primary-950 border border-primary-800 flex items-end p-3 shadow-inner">
          {liveSesi.videoUrl ? (
            <video
              src={liveSesi.videoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform"
            />
          ) : liveSesi.fotoUrl ? (
            <img
              src={liveSesi.fotoUrl}
              alt={liveSesi.produk}
              className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary-600 to-primary-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="relative z-10 w-full flex items-end justify-between">
            <div>
              <span className="rounded bg-secondary-400 px-1.5 py-0.5 text-[10px] font-bold text-primary-950">
                Grade {liveSesi.grade}
              </span>
              <p className="text-sm font-bold text-white truncate mt-1">
                {liveSesi.produk}
              </p>
            </div>
            <span className="text-[10px] text-white/80 font-mono">
              ID #{liveSesi.id}
            </span>
          </div>
        </div>
      </Link>

      <div className="mt-3 flex items-end justify-between">
        <div>
          <p className="text-xs text-primary-400">Tawaran tertinggi</p>
          <p className="text-xl font-bold text-secondary-700">{rp(hargaTertinggi)}</p>
        </div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-secondary-600 font-mono">
          <Clock size={14} />
          {hms(sisa)}
        </p>
      </div>
    </Card>
  );
}
