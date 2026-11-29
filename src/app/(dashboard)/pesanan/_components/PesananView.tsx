"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Clock, CreditCard, PackageCheck, Trash2, Truck } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import FilterBar, { usePeriode } from "@/components/FilterBar";
import { dalamPeriode, ekstrakTanggal } from "@/lib/periode";
import { useToast } from "@/components/Toast";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card, Pill } from "@/components/ui";
import { rp } from "@/lib/format";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api, jsonBody } from "@/lib/api";
import { toPesanan, deduplicatePesanan, ORDER_STATUS_TO_BACKEND, type ApiOrder } from "@/lib/orders";
import type { Pesanan, StatusPesanan } from "@/lib/types";
import DetailPesananModal from "./DetailPesananModal";
import Modal from "@/components/Modal";

const statusList: StatusPesanan[] = [
  "Menunggu Bayar",
  "Dibayar",
  "Dikemas",
  "Dikirim",
  "Selesai",
  "Dibatalkan",
];
export const tone = {
  "Menunggu Bayar": "gray",
  Dibayar: "gold",
  Dikemas: "blue",
  Dikirim: "blue",
  Selesai: "green",
  Dibatalkan: "red",
} as const;

export default function PesananView({ data }: { data?: Pesanan[] }) {
  const {
    pesanan: ctxPesanan,
    updateStatusPesanan,
    konfirmasiBayarPesanan,
    kirimPesanan,
    selesaikanPesanan,
  } = useDashboardData();
  const [apiOrders, setApiOrders] = useState<Pesanan[] | null>(null);
  const toast = useToast();
  const [status, setStatusF] = useState("");
  const [sumber, setSumber] = useState("");
  const periode = usePeriode();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Pesanan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pesanan | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Ambil daftar pesanan riil dari database
  const loadOrders = () => {
    api<{ data: ApiOrder[] }>("/api/seller/orders")
      .then((r) => {
        if (r.data && r.data.length > 0) {
          setApiOrders(r.data.map(toPesanan));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Urutkan ID pesanan dari 1 (terkecil/atas) ke terbesar
  const items = deduplicatePesanan(
    apiOrders ?? (ctxPesanan.length > 0 ? ctxPesanan : data ?? [])
  )
    .slice()
    .sort((a, b) => {
      const numA = parseInt(a.id.replace(/\D/g, ""), 10);
      const numB = parseInt(b.id.replace(/\D/g, ""), 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.id.localeCompare(b.id);
    });

  const promptDeleteOrder = (id: string) => {
    const target = items.find((p) => p.id === id) || (sel?.id === id ? sel : null);
    if (target) {
      setDeleteTarget(target);
    } else {
      setDeleteTarget({
        id,
        pembeli: "Pembeli",
        ikan: "Pesanan Ikan Cupang",
        total: 0,
        status: "Dibayar",
        tanggal: "",
        sumber: "Beli langsung",
        jumlah: 1,
        hargaSatuan: 0,
        ongkir: 0,
      } as Pesanan);
    }
  };

  const confirmDeleteOrder = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const id = deleteTarget.id;

    try {
      if (/^\d+$/.test(id)) {
        await api(`/api/seller/orders/${id}`, { method: "DELETE" });
      }
      setApiOrders((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
      toast(`Pesanan #${id} berhasil dihapus.`);
      if (sel?.id === id) setSel(null);
      setDeleteTarget(null);
    } catch (err: any) {
      toast(err?.message || "Gagal menghapus pesanan.");
    } finally {
      setDeleting(false);
    }
  };

  const count = (s: StatusPesanan) => items.filter(i => i.status === s).length;
  const k = q.toLowerCase();
  const rows = items.filter(
    i =>
      (!status || i.status === status) &&
      (!sumber || i.sumber === sumber) &&
      dalamPeriode(ekstrakTanggal(i.tanggal), periode.value, periode.dari, periode.sampai) &&
      [i.id, i.pembeli, i.ikan].some(v => v.toLowerCase().includes(k))
  );

  const msg: Partial<Record<StatusPesanan, string>> = {
    Dibayar: "Pembayaran dikonfirmasi & masuk ke daftar siap kemas",
    Dikemas: "Pesanan diterima & masuk ke daftar Pengiriman",
    Dikirim: "Pesanan ditandai dikirim & nomor resi diterbitkan",
    Selesai: "Pesanan selesai, dana diteruskan ke saldo & ulasan dibuat",
    Dibatalkan: "Pesanan dibatalkan",
  };

  const setStatus = async (id: string, nextStatus: StatusPesanan, resi?: string, kurir?: string) => {
    if (/^\d+$/.test(id)) {
      try {
        if (nextStatus === "Dikirim") {
          await api(`/api/seller/orders/${id}/ship`, {
            method: "POST",
            body: jsonBody({
              courier: kurir || "JNE YES",
              trackingNumber: resi?.trim() || `JNE-${Date.now().toString().slice(-6)}`,
            }),
          });
        } else {
          const backendStatus = ORDER_STATUS_TO_BACKEND[nextStatus];
          if (backendStatus) {
            await api(`/api/seller/orders/${id}/status`, {
              method: "PATCH",
              body: jsonBody({ status: backendStatus }),
            });
          }
        }

        // Perbarui list lokal
        setApiOrders((prev) =>
          prev
            ? prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
            : prev
        );
      } catch (err: any) {
        toast(err?.message || "Gagal memperbarui status pesanan di database.");
        return;
      }
    }

    if (nextStatus === "Dibayar") {
      konfirmasiBayarPesanan(id);
    } else if (nextStatus === "Dikirim") {
      kirimPesanan(id, resi || "", kurir);
    } else if (nextStatus === "Selesai") {
      selesaikanPesanan(id);
    } else {
      updateStatusPesanan(id, nextStatus, resi);
    }
    if (msg[nextStatus]) toast(msg[nextStatus]!);
  };

  const columns: Column<Pesanan>[] = [
    { header: "ID Pesanan", cell: r => <b>{r.id}</b> },
    { header: "Pembeli", cell: r => r.pembeli },
    {
      header: "Ikan",
      cell: r => (
        <div>
          <p className="font-semibold">{r.ikan}</p>
          <p className="text-xs text-primary-400">{r.jumlah} ekor</p>
        </div>
      ),
    },
    {
      header: "Sumber",
      cell: r => (
        <Pill tone={r.sumber === "Lelang" ? "gold" : "blue"}>{r.sumber}</Pill>
      ),
    },
    {
      header: "Total",
      cell: r => <b>{rp(r.total ?? (r.hargaSatuan * r.jumlah + r.ongkir + (r.biayaGaransi ?? 0)))}</b>,
    },
    { header: "Tanggal", cell: r => r.tanggal },
    { header: "Status", cell: r => <Pill tone={tone[r.status]}>{r.status}</Pill> },
    {
      header: "Aksi",
      cell: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant={r.status === "Dibayar" ? "primary" : "outline"}
            className="!px-3 !py-1.5 text-xs font-semibold"
            onClick={() => setSel(r)}
          >
            {r.status === "Dibayar" ? "Proses" : "Detail"}
          </Button>
          <button
            type="button"
            title="Hapus Pesanan"
            onClick={(e) => {
              e.stopPropagation();
              promptDeleteOrder(r.id);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50 hover:text-red-700 transition shadow-sm"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Topbar
        title="Semua Pesanan"
        subtitle="Kelola status pesanan dari pembelian langsung dan hasil lelang cupang"
      />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Menunggu Bayar"
          value={String(count("Menunggu Bayar"))}
          icon={Clock}
        />
        <StatCard
          variant="blue"
          label="Perlu Diproses"
          value={String(count("Dibayar"))}
          icon={CreditCard}
        />
        <StatCard
          label="Sedang Dikirim"
          value={String(count("Dikirim"))}
          icon={Truck}
        />
        <StatCard
          label="Selesai"
          value={String(count("Selesai"))}
          icon={PackageCheck}
        />
      </div>
      <FilterBar
        total={rows.length}
        periode={periode}
        search={{
          value: q,
          onChange: setQ,
          placeholder: "Cari ID, pembeli, ikan...",
        }}
        filters={[
          {
            label: "Status",
            value: status,
            onChange: setStatusF,
            options: statusList,
          },
          {
            label: "Sumber",
            value: sumber,
            onChange: setSumber,
            options: ["Lelang", "Beli langsung"],
          },
        ]}
      />
      <Card className="!p-2">
        <DataTable
          columns={columns}
          rows={rows}
          empty="Belum ada pesanan di tahap ini"
        />
      </Card>
      <DetailPesananModal
        data={sel}
        onClose={() => setSel(null)}
        onStatus={setStatus}
        onDelete={promptDeleteOrder}
      />

      {/* Modal Konfirmasi Hapus yang Elegan */}
      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Pesanan"
        subtitle={`Konfirmasi penghapusan pesanan #${deleteTarget?.id}`}
        size="max-w-md"
        icon={
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-600 shadow-sm border border-red-200">
            <Trash2 size={20} />
          </div>
        }
        footer={
          <div className="flex w-full items-center justify-end gap-2.5">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className="rounded-xl !px-4 !py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50"
            >
              Batal
            </Button>
            <button
              type="button"
              onClick={confirmDeleteOrder}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 active:bg-red-800 disabled:opacity-50"
            >
              {deleting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  Ya, Hapus Pesanan
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-primary-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus data pesanan ini? Tindakan ini akan menghapus riwayat pesanan dan status pembayarannya secara permanen dari sistem.
          </p>

          {deleteTarget && (
            <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-primary-500">ID Pesanan:</span>
                <span className="font-bold text-primary-900">#{deleteTarget.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-primary-500">Pembeli:</span>
                <span className="font-semibold text-primary-800">{deleteTarget.pembeli}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-primary-500 whitespace-nowrap">Ikan / Produk:</span>
                <span className="font-medium text-primary-800 text-right line-clamp-2">
                  {deleteTarget.ikan}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-primary-100">
                <span className="text-primary-500">Total Transaksi:</span>
                <b className="text-primary-900 font-bold">
                  {rp(deleteTarget.total ?? (deleteTarget.hargaSatuan * deleteTarget.jumlah + deleteTarget.ongkir + (deleteTarget.biayaGaransi ?? 0)))}
                </b>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-800">
            <AlertTriangle size={18} className="shrink-0 text-amber-600 mt-0.5" />
            <p className="leading-snug">
              Data yang sudah dihapus tidak dapat dipulihkan kembali dari sistem.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}