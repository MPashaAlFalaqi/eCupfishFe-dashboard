"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Truck, PackageCheck, Hourglass, AlertCircle, Trash2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import FilterBar, { usePeriode } from "@/components/FilterBar";
import { dalamPeriode, ekstrakTanggal } from "@/lib/periode";
import { useToast } from "@/components/Toast";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import Modal from "@/components/Modal";
import { api, fileUrl } from "@/lib/api";
import type { ApiOrder } from "@/lib/orders";
import { orderToPengiriman } from "@/lib/shipments";
import type { Pengiriman } from "@/lib/types";
import StatusBadge from "./StatusBadge";
import DetailPengirimanModal from "./DetailPengirimanModal";

export default function PengirimanView({ data }: { data?: Pengiriman[] }) {
  const { pengiriman: ctxPengiriman, deletePengiriman } = useDashboardData();
  const toast = useToast();
  const [apiShipments, setApiShipments] = useState<Pengiriman[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pengiriman | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadShipments = () => {
    api<{ data: ApiOrder[] }>("/api/seller/orders")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          const eligible = r.data.filter((o) =>
            ["PAID", "PACKING", "SHIPPED", "COMPLETED"].includes(o.status)
          );
          setApiShipments(eligible.map(orderToPengiriman));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadShipments();
  }, []);

  const list = apiShipments ?? (ctxPengiriman.length > 0 ? ctxPengiriman : data ?? []);

  const promptDeleteShipment = (id: string) => {
    const target = list.find((p) => p.id === id) || (sel?.id === id ? sel : null);
    if (target) {
      setDeleteTarget(target);
    }
  };

  const confirmDeleteShipment = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const id = deleteTarget.id;
    const cleanId = id.replace(/\D/g, "") || id;

    try {
      if (/^\d+$/.test(cleanId)) {
        await api(`/api/seller/orders/${cleanId}`, { method: "DELETE" });
      }
      setApiShipments((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
      deletePengiriman(id);
      toast(`Data pengiriman #${id} berhasil dihapus.`);
      if (sel?.id === id) setSel(null);
      setDeleteTarget(null);
    } catch (err: any) {
      toast(err?.message || "Gagal menghapus data pengiriman.");
    } finally {
      setDeleting(false);
    }
  };

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [kurir, setKurir] = useState("");
  const periode = usePeriode();
  const [sel, setSel] = useState<Pengiriman | null>(null);

  const k = q.toLowerCase();
  const kurirList = Array.from(new Set(list.map(r => r.kurir).filter(Boolean)));

  const rows = list.filter(r => {
    const matchStatus = !status || r.status === status;
    const matchKurir = !kurir || r.kurir === kurir;
    const matchPeriode = dalamPeriode(
      ekstrakTanggal(r.tanggalKirim),
      periode.value,
      periode.dari,
      periode.sampai
    );
    const matchQuery =
      !k ||
      [r.id, r.resi, r.pembeli, r.ikan, r.kurir, r.alamat].some(v =>
        v.toLowerCase().includes(k)
      );
    return matchStatus && matchKurir && matchPeriode && matchQuery;
  });

  const diproses = list.filter(r => r.status === "Diproses").length;
  const dalamKirim = list.filter(r => r.status === "Dalam Pengiriman").length;
  const diterima = list.filter(r => r.status === "Diterima").length;
  const terlambat = list.filter(r => r.status === "Terlambat").length;

  const columns: Column<Pengiriman>[] = [
    {
      header: "No. Pesanan",
      cell: r => (
        <div>
          <b className="text-primary-900 font-bold">{r.id}</b>
          <p className="text-xs text-primary-400">Grade {r.grade}</p>
        </div>
      ),
    },
    {
      header: "Pembeli & Alamat",
      cell: r => (
        <div className="max-w-[220px]">
          <p className="font-semibold text-primary-900 leading-tight">{r.pembeli}</p>
          <p className="text-xs text-primary-500 truncate" title={r.alamat}>
            {r.alamat}
          </p>
          <p className="text-[11px] text-primary-400">{r.telp}</p>
        </div>
      ),
    },
    {
      header: "Ikan & Jumlah",
      cell: r => (
        <div className="flex items-center gap-2.5">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-primary-100 bg-primary-50">
            {r.fotoUrl ? (
              <img
                src={fileUrl(r.fotoUrl)}
                alt={r.ikan}
                className="h-full w-full object-cover"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-primary-400 text-xs font-bold">
                🐟
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-primary-900 leading-tight truncate max-w-[200px]" title={r.ikan}>
              {r.ikan}
            </p>
            <p className="text-[11px] text-primary-400">Grade {r.grade}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Jenis Kurir",
      cell: r => (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-800">
          <Truck size={14} className="text-primary-500 shrink-0" />
          {r.kurir}
        </span>
      ),
    },
    {
      header: "No. Resi Pengiriman",
      cell: r =>
        r.resi && r.resi !== "—" ? (
          <button
            type="button"
            onClick={() => setSel(r)}
            title="Klik untuk ubah resi / kurir"
            className="inline-block rounded border border-primary-200 bg-primary-50 px-2 py-0.5 font-mono text-xs font-bold text-primary-900 hover:bg-primary-100 hover:border-primary-300 transition cursor-pointer"
          >
            {r.resi}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSel(r)}
            title="Klik untuk input nomor resi"
            className="inline-flex items-center gap-1 rounded border border-dashed border-primary-300 bg-primary-50/50 hover:bg-primary-100 px-2 py-0.5 text-xs text-primary-700 font-semibold transition cursor-pointer"
          >
            + Input Resi
          </button>
        ),
    },
    {
      header: "Status Kirim",
      cell: r => <StatusBadge status={r.status} />,
    },
    {
      header: "Tanggal Kirim",
      cell: r => <span className="text-xs text-primary-600">{r.tanggalKirim}</span>,
    },
    {
      header: "Aksi",
      cell: r => (
        <div className="flex items-center gap-1.5">
          <Button
            variant={r.status === "Dalam Pengiriman" ? "primary" : "outline"}
            className="!px-3.5 !py-1 text-xs font-semibold"
            onClick={() => setSel(r)}
          >
            {r.status === "Diproses"
              ? "Kirim"
              : r.status === "Diterima"
              ? "Detail"
              : "Lacak"}
          </Button>
          <button
            type="button"
            title="Hapus Pengiriman"
            onClick={(e) => {
              e.stopPropagation();
              promptDeleteShipment(r.id);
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
        title="Pengiriman Ikan"
        subtitle="Pantau status kirim, kurir, dan no. resi seluruh pesanan pembeli yang terintegrasi"
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Sedang Diproses"
          value={String(diproses)}
          note="Siap kemas & tunggu kurir"
          icon={Hourglass}
        />
        <StatCard
          variant="blue"
          label="Dalam Pengiriman"
          value={String(dalamKirim)}
          note="Paket dalam perjalanan"
          icon={Truck}
        />
        <StatCard
          label="Diterima Pembeli"
          value={String(diterima)}
          note="Pesanan tiba dengan selamat"
          icon={PackageCheck}
        />
        <StatCard
          label="Perlu Perhatian"
          value={String(terlambat)}
          note={terlambat > 0 ? "Melewati jadwal estimasi" : "Semua pengiriman lancar"}
          noteTone={terlambat > 0 ? "red" : "blue"}
          icon={AlertCircle}
        />
      </div>

      <FilterBar
        total={rows.length}
        periode={periode}
        search={{
          value: q,
          onChange: setQ,
          placeholder: "Cari nomor resi, ID pesanan, pembeli, ikan...",
        }}
        filters={[
          {
            label: "Status",
            value: status,
            onChange: setStatus,
            options: ["Diproses", "Dalam Pengiriman", "Diterima", "Terlambat"],
          },
          {
            label: "Kurir",
            value: kurir,
            onChange: setKurir,
            options: kurirList,
          },
        ]}
      />

      <Card className="!p-2">
        <DataTable
          columns={columns}
          rows={rows}
          empty="Pengiriman tidak ditemukan untuk filter ini"
          rowClassName={r =>
            r.status === "Dalam Pengiriman"
              ? "bg-primary-50/50"
              : r.status === "Terlambat"
              ? "bg-red-50/40"
              : ""
          }
        />
      </Card>

      <DetailPengirimanModal
        data={sel}
        onClose={() => setSel(null)}
        onUpdated={loadShipments}
        onDelete={promptDeleteShipment}
      />

      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Data Pengiriman"
        subtitle={`Konfirmasi penghapusan pengiriman pesanan #${deleteTarget?.id}`}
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
              onClick={confirmDeleteShipment}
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
                  Ya, Hapus Data
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-primary-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus data pengiriman ini? Menghapus data ini juga akan menghapus riwayat pesanan terkait secara permanen dari sistem.
          </p>

          {deleteTarget && (
            <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-primary-500">No. Pesanan:</span>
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
                <span className="text-primary-500">Kurir & Resi:</span>
                <span className="font-mono font-bold text-primary-900">
                  {deleteTarget.kurir} · {deleteTarget.resi}
                </span>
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
