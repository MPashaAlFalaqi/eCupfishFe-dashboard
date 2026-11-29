"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, RefreshCw, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import FilterBar, { usePeriode } from "@/components/FilterBar";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card } from "@/components/ui";
import { rp } from "@/lib/format";
import { rpRingkas, type Trx } from "@/lib/laporan";
import {
  BULAN,
  PERIODE_OPSI,
  fmtTanggal,
  isoTanggal,
  rentang,
} from "@/lib/periode";
import { api, ApiError } from "@/lib/api";
import ExportMenu from "./ExportMenu";

interface ApiReportOrder {
  id: number;
  orderCode: string;
  source: "DIRECT" | "AUCTION";
  subtotal: number;
  grandTotal: number;
  createdAt: string;
  items?: { productName: string; quantity: number; subtotal: number }[];
  payout?: {
    grossAmount: number;
    platformFee: number;
    gatewayFee: number;
    netAmount: number;
  } | null;
}

interface ApiApprovedClaim {
  id: number;
  claimCode: string;
  approvedAmount?: number | null;
  claimValue: number;
  resolutionType?: string | null;
  createdAt: string;
}

interface ReportResponse {
  data: {
    grossRevenue: number;
    netRevenue: number;
    platformFees: number;
    gatewayFees: number;
    refundExpenses: number;
    totalExpenses: number;
    totalOrders: number;
    totalFishSold: number;
    orders: ApiReportOrder[];
    approvedClaims?: ApiApprovedClaim[];
  };
}

const DAY = 86400000;
const tambah = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
const endOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
const jumlah = (a: Trx[], j: Trx["jenis"]) =>
  a.filter((t) => t.jenis === j).reduce((n, t) => n + t.jumlah, 0);
const persen = (a: number, b: number) =>
  b > 0
    ? `${a >= b ? "+" : "-"}${((Math.abs(a - b) / b) * 100)
        .toFixed(1)
        .replace(".", ",")}% dari periode sebelumnya`
    : undefined;
const pendek = (d: Date) => `${d.getDate()} ${BULAN[d.getMonth()]}`;

function buatBucket(mulai: Date, akhir: Date) {
  const s = startOfDay(mulai);
  const eEnd = endOfDay(akhir);
  const hari = Math.round((+startOfDay(akhir) - +s) / DAY) + 1;
  const mode = hari <= 14 ? "Harian" : hari <= 62 ? "Mingguan" : "Bulanan";
  const out: { label: string; dari: Date; sampai: Date }[] = [];
  if (mode === "Harian") {
    for (let d = s; d <= eEnd; d = tambah(d, 1)) {
      out.push({ label: pendek(d), dari: startOfDay(d), sampai: endOfDay(d) });
    }
  } else if (mode === "Mingguan") {
    for (let d = s; d <= eEnd; d = tambah(d, 7)) {
      const e = tambah(d, 6) > akhir ? akhir : tambah(d, 6);
      out.push({
        label:
          d.getMonth() === e.getMonth()
            ? `${d.getDate()}–${pendek(e)}`
            : `${pendek(d)}–${pendek(e)}`,
        dari: startOfDay(d),
        sampai: endOfDay(e),
      });
    }
  } else {
    for (
      let d = new Date(s.getFullYear(), s.getMonth(), 1);
      d <= eEnd;
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    ) {
      const akhirBulan = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      out.push({
        label: `${BULAN[d.getMonth()]} ${d.getFullYear()}`,
        dari: startOfDay(d < s ? s : d),
        sampai: endOfDay(akhirBulan > akhir ? akhir : akhirBulan),
      });
    }
  }
  return { mode, out };
}

function Rincian({
  judul,
  items,
}: {
  judul: string;
  items: [string, number][];
}) {
  const max = Math.max(1, ...items.map((i) => i[1]));
  return (
    <Card>
      <h3 className="mb-3 font-semibold">{judul}</h3>
      {items.length === 0 ? (
        <p className="py-4 text-sm text-primary-400">Tidak ada data.</p>
      ) : (
        <ul className="space-y-3">
          {items.map(([nama, n]) => (
            <li key={nama}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{nama}</span>
                <b>{rp(n)}</b>
              </div>
              <div className="h-1.5 rounded-full bg-primary-50">
                <div
                  className="h-full origin-left animate-grow-x rounded-full bg-primary-400"
                  style={{ width: `${(n / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function LaporanView() {
  const [report, setReport] = useState<ReportResponse["data"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const periode = usePeriode("");
  const [sumber, setSumber] = useState("");
  const [produk, setProduk] = useState("");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<ReportResponse>("/api/seller/reports");
      setReport(res.data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal memuat laporan keuangan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const transaksiSinkron = useMemo<Trx[]>(() => {
    if (!report) return [];
    const list: Trx[] = [];

    for (const o of report.orders ?? []) {
      const tgl = new Date(o.createdAt);
      if (Number.isNaN(tgl.getTime())) continue;
      const firstProd = o.items?.[0]?.productName ?? "Penjualan Ikan";
      const srcLabel = o.source === "AUCTION" ? "Lelang" : "Beli langsung";

      list.push({
        tanggal: tgl,
        jenis: "Pendapatan",
        kategori: "Penjualan",
        produk: firstProd,
        sumber: srcLabel,
        jumlah: o.subtotal,
      });
    }

    for (const c of report.approvedClaims ?? []) {
      const tgl = new Date(c.createdAt);
      if (Number.isNaN(tgl.getTime())) continue;
      const nominal = c.approvedAmount ?? c.claimValue ?? 0;
      if (nominal > 0) {
        list.push({
          tanggal: tgl,
          jenis: "Pengeluaran",
          kategori: "Refund Klaim Garansi",
          produk: "",
          sumber: "",
          jumlah: nominal,
        });
      }
    }

    return list;
  }, [report]);

  const produkOpsi = useMemo(
    () =>
      Array.from(
        new Set(
          transaksiSinkron
            .filter((t) => t.jenis === "Pendapatan" && t.produk)
            .map((t) => t.produk)
        )
      ),
    [transaksiSinkron]
  );

  const tanggalAwalData = useMemo(() => {
    if (transaksiSinkron.length === 0) return startOfDay(new Date());
    return startOfDay(
      transaksiSinkron.reduce(
        (min, t) => (t.tanggal < min ? t.tanggal : min),
        transaksiSinkron[0].tanggal
      )
    );
  }, [transaksiSinkron]);

  const [mulai, akhir] = useMemo(() => {
    const [a, b] = rentang(periode.value, periode.dari, periode.sampai);
    const todayEnd = endOfDay(new Date());
    return [a ?? tanggalAwalData, b ?? todayEnd] as const;
  }, [periode.value, periode.dari, periode.sampai, tanggalAwalData]);

  const valid = mulai <= akhir;

  const saring = (dari: Date, sampai: Date) =>
    transaksiSinkron.filter(
      (t) =>
        t.tanggal >= dari &&
        t.tanggal <= sampai &&
        (!sumber || (t.jenis === "Pendapatan" && t.sumber === sumber)) &&
        (!produk || (t.jenis === "Pendapatan" && t.produk === produk))
    );

  const data = useMemo(
    () => (valid ? saring(mulai, akhir) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mulai, akhir, sumber, produk, transaksiSinkron]
  );

  const sebelum = useMemo(() => {
    if (!valid) return [];
    const hari = Math.round((+startOfDay(akhir) - +startOfDay(mulai)) / DAY) + 1;
    const e = endOfDay(tambah(startOfDay(mulai), -1));
    return saring(startOfDay(tambah(e, -(hari - 1))), e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mulai, akhir, sumber, produk, transaksiSinkron]);

  const pend = jumlah(data, "Pendapatan");
  const peng = jumlah(data, "Pengeluaran");
  const laba = pend - peng;
  const nTrx = data.filter((t) => t.jenis === "Pendapatan").length;

  const { out: bucket } = useMemo(
    () => (valid ? buatBucket(mulai, akhir) : { mode: "Harian", out: [] }),
    [mulai, akhir, valid]
  );

  const baris = bucket.map((b) => {
    const x = data.filter((t) => t.tanggal >= b.dari && t.tanggal <= b.sampai);
    return {
      id: b.label,
      label: b.label,
      pend: jumlah(x, "Pendapatan"),
      peng: jumlah(x, "Pengeluaran"),
    };
  });

  const perProduk = Object.entries(
    data
      .filter((t) => t.jenis === "Pendapatan")
      .reduce<Record<string, number>>(
        (m, t) => ({ ...m, [t.produk]: (m[t.produk] ?? 0) + t.jumlah }),
        {}
      )
  ).sort((a, b) => b[1] - a[1]);

  const perKategori = Object.entries(
    data
      .filter((t) => t.jenis === "Pengeluaran")
      .reduce<Record<string, number>>(
        (m, t) => ({ ...m, [t.kategori]: (m[t.kategori] ?? 0) + t.jumlah }),
        {}
      )
  ).sort((a, b) => b[1] - a[1]);

  const kolom: Column<(typeof baris)[number]>[] = [
    { header: "Periode", cell: (r) => <b>{r.label}</b> },
    { header: "Pendapatan", cell: (r) => rp(r.pend) },
    { header: "Refund Klaim", cell: (r) => rp(r.peng) },
    {
      header: "Pendapatan Bersih",
      cell: (r) => {
        const l = r.pend - r.peng;
        return (
          <b className={l >= 0 ? "text-emerald-600" : "text-red-600"}>
            {l >= 0 ? "+" : "-"} {rp(Math.abs(l))}
          </b>
        );
      },
    },
  ];

  const ringkasFilter =
    [
      sumber && `Sumber: ${sumber}`,
      produk && `Produk: ${produk}`,
    ]
      .filter(Boolean)
      .join(", ") || "Tanpa filter tambahan";

  const csv: (string | number)[][] = [
    ["Laporan Keuangan eCupFish"],
    ["Periode", `${fmtTanggal(mulai)} - ${fmtTanggal(akhir)}`],
    ["Filter", ringkasFilter],
    [],
    ["Periode", "Pendapatan (Rp)", "Refund Klaim (Rp)", "Pendapatan Bersih (Rp)"],
    ...baris.map((b) => [b.label, b.pend, b.peng, b.pend - b.peng]),
    ["Total", pend, peng, laba],
  ];

  return (
    <>
      <Topbar
        title="Laporan Keuangan & Penjualan"
        subtitle={
          valid
            ? `Periode ${fmtTanggal(mulai)} – ${fmtTanggal(akhir)}`
            : "Tanggal awal harus sebelum tanggal akhir"
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={loadReport} disabled={loading}>
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Segarkan
            </Button>
            <ExportMenu
              rows={csv}
              fileName={`laporan-keuangan-${isoTanggal(mulai)}_${isoTanggal(akhir)}.csv`}
            />
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <FilterBar
        periode={periode}
        opsiPeriode={PERIODE_OPSI}
        filters={[
          {
            label: "Sumber",
            value: sumber,
            onChange: setSumber,
            options: ["Lelang", "Beli langsung"],
          },
          {
            label: "Produk",
            value: produk,
            onChange: setProduk,
            options: produkOpsi,
          },
        ]}
      />

      {(sumber || produk) && (
        <p className="-mt-2 mb-4 text-xs text-primary-400">
          Filter sumber dan produk hanya berlaku untuk pendapatan penjualan.
        </p>
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          variant="navy"
          label="Total Pendapatan"
          value={rpRingkas(pend)}
          note={
            persen(pend, jumlah(sebelum, "Pendapatan")) ??
            "Omzet ikan (di luar ongkir & garansi)"
          }
          icon={Wallet}
        />
        <StatCard
          label="Refund Klaim Garansi"
          value={rpRingkas(peng)}
          note={persen(peng, jumlah(sebelum, "Pengeluaran"))}
          noteTone={peng > jumlah(sebelum, "Pengeluaran") ? "red" : "blue"}
          icon={ArrowDownRight}
        />
        <StatCard
          label="Pendapatan Bersih"
          value={rpRingkas(laba)}
          note={
            pend > 0
              ? `Margin ${((laba / pend) * 100).toFixed(1).replace(".", ",")}%`
              : undefined
          }
          icon={TrendingUp}
        />
        <StatCard
          label="Total Transaksi"
          value={`${nTrx} pesanan`}
          note="Data langsung dari backend"
          icon={ShoppingBag}
        />
      </div>

      {loading && !report ? (
        <Card>
          <p className="py-10 text-center text-primary-400">
            Memuat laporan keuangan dari server...
          </p>
        </Card>
      ) : data.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-primary-400">
            Tidak ada transaksi pada filter ini.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <h3 className="mb-2 font-semibold">Rincian Laba Rugi</h3>
            <DataTable
              columns={kolom}
              rows={[...baris, { id: "total", label: "Total", pend, peng }]}
              rowClassName={(r) =>
                r.id === "total" ? "bg-primary-50/70 font-bold" : ""
              }
            />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Rincian judul="Pendapatan per Produk" items={perProduk} />
            <Rincian judul="Refund per Kategori" items={perKategori} />
          </div>
        </div>
      )}
    </>
  );
}
