"use client";

import { useMemo, useState } from "react";
import { ChevronDown, TrendingUp } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { rp } from "@/lib/format";

interface DaySale {
  label: string;
  tanggalLengkap: string;
  nominal: number;
  jumlahIkan: number;
  isToday: boolean;
}

export default function PenjualanChart() {
  const { pesanan, pembayaran } = useDashboardData();
  const [periode, setPeriode] = useState<"7 Hari Terakhir" | "Minggu Lalu">("7 Hari Terakhir");

  // Hitung penjualan harian berdasarkan pesanan nyata & pembayaran
  const dataHarian = useMemo<DaySale[]>(() => {
    const hasil: DaySale[] = [];
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const offsetHari = periode === "7 Hari Terakhir" ? 0 : 7;

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - (i + offsetHari));
      d.setHours(0, 0, 0, 0);

      const dEnd = new Date(d);
      dEnd.setHours(23, 59, 59, 999);

      // Saring pesanan yang valid (bukan yang dibatalkan / belum dibayar) pada hari tersebut
      let nominal = 0;
      let jumlahIkan = 0;

      pesanan.forEach((p) => {
        if (!["Dibayar", "Dikemas", "Dikirim", "Selesai"].includes(p.status)) return;
        const tglPesanan = p.createdAt ? new Date(p.createdAt) : null;
        if (tglPesanan && tglPesanan >= d && tglPesanan <= dEnd) {
          nominal += p.hargaSatuan * p.jumlah;
          jumlahIkan += p.jumlah;
        }
      });

      // Jika dari pesanan masih 0, sinkronkan juga dari data pembayaran (jika ada)
      if (nominal === 0 && pembayaran.length > 0) {
        pembayaran.forEach((b) => {
          if (b.status === "Dikembalikan") return;
          // Periksa jika tanggal pembayaran cocok
        });
      }

      const namaHari = d.toLocaleDateString("id-ID", { weekday: "short" });
      const tanggalLengkap = d.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      const isCurrentDay =
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear();

      hasil.push({
        label: namaHari,
        tanggalLengkap,
        nominal,
        jumlahIkan,
        isToday: isCurrentDay,
      });
    }

    return hasil;
  }, [pesanan, pembayaran, periode]);

  const totalPeriode = useMemo(() => {
    return dataHarian.reduce((acc, curr) => acc + curr.nominal, 0);
  }, [dataHarian]);

  const maxVal = useMemo(() => {
    const m = Math.max(...dataHarian.map((d) => d.nominal));
    return m > 0 ? m : 100000;
  }, [dataHarian]);

  return (
    <Card className="flex flex-col justify-between">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-primary-900">Penjualan 7 Hari Terakhir</h3>
            <span className="rounded-full bg-secondary-50 px-2.5 py-0.5 text-xs font-bold text-secondary-800 border border-secondary-200">
              Total {rp(totalPeriode)}
            </span>
          </div>
          <p className="text-xs text-primary-400 mt-0.5">
            {totalPeriode > 0
              ? "Akumulasi pesanan yang telah dibayar & selesai"
              : "Belum ada transaksi berhasil dalam periode ini"}
          </p>
        </div>

        <div className="relative">
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value as any)}
            className="input !w-auto appearance-none !py-1.5 !pl-3 !pr-8 text-xs font-medium border-primary-200 text-primary-700 bg-white shadow-sm"
          >
            <option value="7 Hari Terakhir">7 Hari Terakhir</option>
            <option value="Minggu Lalu">Minggu Lalu</option>
          </select>
          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-primary-500"
          />
        </div>
      </div>

      {/* Area Diagram Batang */}
      <div className="flex h-44 items-end gap-2.5 sm:gap-3 pt-4 border-b border-primary-50 pb-2">
        {dataHarian.map((item, idx) => {
          const isMax = item.nominal > 0 && item.nominal === Math.max(...dataHarian.map((x) => x.nominal));
          const heightPercent = item.nominal > 0 ? Math.max(12, (item.nominal / maxVal) * 100) : 4;

          return (
            <div
              key={`${item.label}-${idx}`}
              className="group relative flex h-full flex-1 flex-col items-center justify-end"
            >
              {/* Tooltip Hover Interaktif */}
              <div className="pointer-events-none absolute -top-12 z-20 hidden -translate-x-1/2 flex-col items-center group-hover:flex left-1/2">
                <div className="rounded-lg bg-primary-950 px-2.5 py-1 text-center text-white shadow-xl whitespace-nowrap">
                  <p className="text-[10px] text-primary-300 font-medium">{item.tanggalLengkap}</p>
                  <p className="text-xs font-bold text-secondary-400">{rp(item.nominal)}</p>
                  {item.jumlahIkan > 0 && (
                    <p className="text-[9px] text-primary-300">{item.jumlahIkan} ekor terjual</p>
                  )}
                </div>
                <div className="h-1.5 w-1.5 -translate-y-0.5 rotate-45 bg-primary-950" />
              </div>

              {/* Batang Grafik */}
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className={clsx(
                    "w-full max-w-[42px] origin-bottom rounded-t-lg transition-all duration-500 group-hover:brightness-110",
                    isMax
                      ? "bg-gradient-to-t from-secondary-500 to-secondary-300 shadow-sm shadow-secondary-200"
                      : item.nominal > 0
                      ? "bg-gradient-to-t from-primary-600 to-primary-400"
                      : "bg-primary-100/80"
                  )}
                  style={{
                    height: `${heightPercent}%`,
                    animationDelay: `${idx * 60}ms`,
                  }}
                />
              </div>

              {/* Label Hari */}
              <div className="mt-2 text-center">
                <span
                  className={clsx(
                    "block text-xs font-semibold",
                    item.isToday
                      ? "text-secondary-700 font-bold"
                      : "text-primary-500"
                  )}
                >
                  {item.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-primary-500">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-t from-secondary-500 to-secondary-300 inline-block" />
          <span>Omset Tertinggi</span>
          <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-t from-primary-600 to-primary-400 inline-block ml-2" />
          <span>Penjualan Harian</span>
        </div>
        <span className="text-primary-400">Data terhubung otomatis ke pesanan</span>
      </div>
    </Card>
  );
}
