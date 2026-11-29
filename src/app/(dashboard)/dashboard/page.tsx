"use client";

import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, Gavel, Package, Truck, Wallet, CheckCircle2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card, Pill } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { rp } from "@/lib/format";
import { rpRingkas } from "@/lib/laporan";
import PenjualanChart from "./_components/PenjualanChart";
import LelangBerlangsung from "./_components/LelangBerlangsung";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { toIkan, type ApiProduct } from "@/lib/products";
import { deduplicatePesanan } from "@/lib/orders";

export const dynamic = "force-dynamic";

interface RowTindakan {
  id: string;
  ikan: string;
  pembeli: string;
  total: string;
  status: string;
  sumber: "Beli langsung" | "Lelang";
  warna: "blue" | "gold";
}

const statusTone: Record<string, "gold" | "blue" | "gray" | "green" | "red"> = {
  "Menunggu Bayar": "gray",
  Dibayar: "gold",
  Dikemas: "blue",
  Dikirim: "blue",
};

const columns: Column<RowTindakan>[] = [
  {
    header: "Ikan & Pesanan",
    cell: r => (
      <div className="flex items-center gap-2.5">
        <div
          className={clsx(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
            r.warna === "gold"
              ? "bg-secondary-100 text-secondary-800 border border-secondary-200"
              : "bg-primary-100 text-primary-800"
          )}
        >
          {r.sumber === "Lelang" ? "🔨" : "🛍️"}
        </div>
        <div>
          <p className="font-bold text-sm text-primary-900 truncate max-w-[180px] sm:max-w-[220px]">
            {r.ikan}
          </p>
          <p className="text-[11px] text-primary-400">
            #{r.id} · {r.pembeli}
          </p>
        </div>
      </div>
    ),
  },
  {
    header: "Total",
    cell: r => <b className="text-primary-900 text-sm">{r.total}</b>,
  },
  {
    header: "Status",
    cell: r => <Pill tone={statusTone[r.status] ?? "blue"}>{r.status}</Pill>,
  },
  {
    header: "Aksi",
    cell: r => (
      <Link href={r.status === "Dikemas" ? "/pengiriman" : "/pesanan"}>
        <Button
          variant={r.status === "Dibayar" ? "gold" : "primary"}
          className="!px-3 !py-1 !text-xs whitespace-nowrap"
        >
          {r.status === "Dibayar" ? "Kemas" : r.status === "Dikemas" ? "Kirim" : "Detail"}
        </Button>
      </Link>
    ),
  },
];

const bar = {
  red: ["bg-red-500", "text-red-500"],
  gold: ["bg-secondary-500", "text-secondary-600"],
  blue: ["bg-primary-400", "text-primary-500"],
} as const;

export default function DashboardPage() {
  const [namaAdmin, setNamaAdmin] = useState("Admin");
  const router = useRouter();
  const { ikan, setIkan, pesanan, pengiriman, pembayaran, sesi, klaim } = useDashboardData();

  useEffect(() => {
    const token =
      localStorage.getItem("admin_token") || localStorage.getItem("ecf_token");
    const adminData =
      localStorage.getItem("admin_data") || localStorage.getItem("ecf_user");

    if (!token) {
      router.push("/login");
    } else if (adminData) {
      try {
        const parsedData = JSON.parse(adminData);
        if (parsedData?.name) {
          setNamaAdmin(parsedData.name);
        }
      } catch {}
    }

    // Ambil data produk stok terkini dari database MySQL
    api<{ data: ApiProduct[] }>("/api/seller/products?limit=100")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          setIkan(r.data.map(toIkan));
        }
      })
      .catch(() => {});
  }, [router, setIkan]);

  // Sinkronisasi seluruh metrik dari context
  const totalPendapatan = pembayaran
    .filter(b => b.status !== "Dikembalikan")
    .reduce((n, b) => n + (b.kotor - b.komisi - b.gateway), 0);

  const totalStok = ikan.reduce((n, i) => n + i.stok, 0);
  const varianHampirHabis = ikan.filter(i => i.stok <= (i.ambangBatas ?? 5)).length;

  const lelangLive = sesi.filter(s => s.status === "Live");
  const totalPenawar = new Set(
    lelangLive.flatMap(s => s.bids.map(b => b.nama))
  ).size;

  const perluDikirim = pengiriman.filter(
    k => k.status === "Diproses" || k.status === "Dalam Pengiriman"
  ).length;
  const terlambat = pengiriman.filter(k => k.status === "Terlambat").length;

  const rawAktif = pesanan.filter(p => ["Dibayar", "Dikemas"].includes(p.status));
  const uniqueAktif = deduplicatePesanan(rawAktif);

  const pesananAktif: RowTindakan[] = uniqueAktif
    .slice(0, 5)
    .map(p => ({
      id: p.id,
      ikan: p.ikan,
      pembeli: p.pembeli,
      total: rp(p.hargaSatuan * p.jumlah + p.ongkir),
      status: p.status,
      sumber: p.sumber,
      warna: p.sumber === "Lelang" ? "gold" : "blue",
    }));

  const stokRendah = [...ikan].sort((a, b) => a.stok - b.stok).slice(0, 4);
  const maksStok = Math.max(1, ...stokRendah.map(s => s.stok));

  const tugasMenunggu =
    uniqueAktif.filter(p => p.status === "Dibayar").length +
    klaim.filter(k => k.status === "Pending").length;

  const tanggal = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const split = "xl:grid-cols-[1.65fr_1fr]";

  return (
    <>
      <Topbar
        title={`Selamat pagi, ${namaAdmin} 👋`}
        subtitle={`${tanggal} · ${tugasMenunggu} tugas menunggu tindakan`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          variant="navy"
          label="Pendapatan Bersih"
          value={rpRingkas(totalPendapatan)}
          note="Sinkron dari pembayaran masuk"
          icon={Wallet}
        />
        <StatCard
          label="Stok Tersedia"
          value={`${totalStok.toLocaleString("id-ID")} ekor`}
          note={`${varianHampirHabis} varian perlu pantauan`}
          noteTone={varianHampirHabis > 0 ? "red" : "blue"}
          icon={Package}
        />
        <StatCard
          label="Lelang Aktif"
          value={`${lelangLive.length} sesi`}
          note={`${totalPenawar} penawar aktif`}
          noteTone="blue"
          icon={Gavel}
          iconTone="gold"
        />
        <StatCard
          label="Pengiriman Aktif"
          value={`${perluDikirim} pesanan`}
          note={
            terlambat > 0
              ? `${terlambat} melewati batas kirim`
              : "Semua jadwal aman"
          }
          noteTone={terlambat > 0 ? "red" : "blue"}
          icon={Truck}
        />
      </div>

      <div className={`mt-4 grid gap-4 ${split}`}>
        <PenjualanChart />
        <LelangBerlangsung />
      </div>

      <div className={`mt-4 grid gap-4 ${split}`}>
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-primary-900">Pesanan Perlu Tindakan</h3>
              {pesananAktif.length > 0 && (
                <span className="rounded-full bg-secondary-100 px-2 py-0.5 text-xs font-bold text-secondary-900 border border-secondary-200">
                  {pesananAktif.length} tindakan
                </span>
              )}
            </div>
            <Link
              href="/pesanan"
              className="text-xs font-semibold text-primary-600 hover:text-primary-800"
            >
              Lihat semua pesanan →
            </Link>
          </div>

          {pesananAktif.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-2">
                <CheckCircle2 size={22} />
              </div>
              <p className="font-semibold text-sm text-primary-900">Semua Pesanan Terkendali</p>
              <p className="text-xs text-primary-400 mt-0.5 max-w-sm">
                Belum ada pesanan baru yang butuh pengemasan atau pengiriman saat ini.
              </p>
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={pesananAktif}
            />
          )}
        </Card>

        <Card className="flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-primary-900">Stok Terendah</h3>
            <AlertTriangle size={16} className="text-secondary-500" />
          </div>
          {stokRendah.length === 0 ? (
            <div className="py-8 text-center text-xs text-primary-400">
              Belum ada data stok ikan terdaftar.
            </div>
          ) : (
            <ul className="space-y-4">
              {stokRendah.map(s => {
                const threshold = s.ambangBatas ?? 5;
                const [b, t] =
                  bar[s.stok === 0 ? "red" : s.stok <= threshold ? "gold" : "blue"];
                return (
                  <li key={s.id}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-medium text-primary-900 truncate max-w-[200px]" title={s.nama}>
                        {s.nama}
                      </span>
                      <b className={t}>{s.stok} ekor</b>
                    </div>
                    <div className="h-1.5 rounded-full bg-primary-50 overflow-hidden">
                      <div
                        className={`h-full origin-left animate-grow-x rounded-full ${b}`}
                        style={{ width: `${Math.min(100, Math.max(8, (s.stok / maksStok) * 100))}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/stok" className="mt-auto block pt-6">
            <Button variant="outline" className="w-full">
              Kelola Stok
            </Button>
          </Link>
        </Card>
      </div>
    </>
  );
}