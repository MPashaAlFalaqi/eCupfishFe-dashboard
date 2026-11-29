"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, FileText, Plus, Radio, Eye, Trash2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import FilterBar, { usePeriode } from "@/components/FilterBar";
import { dalamPeriode, ekstrakTanggal } from "@/lib/periode";
import { useToast } from "@/components/Toast";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card, Pill } from "@/components/ui";
import { bidTertinggi, hms, rp } from "@/lib/format";
import { useDashboardData } from "@/components/DashboardDataProvider";
import Modal from "@/components/Modal";
import { api } from "@/lib/api";
import { toSesiLelang, type ApiAuction } from "@/lib/auctions";
import type { SesiLelang, StatusSesi } from "@/lib/types";

const statusList: StatusSesi[] = ["Live", "Terjadwal", "Draft", "Selesai", "Dibatalkan"];
export const tone = {
  Live: "gold",
  Terjadwal: "blue",
  Draft: "gray",
  Selesai: "green",
  Dibatalkan: "red",
} as const;

interface SesiViewProps {
  data?: SesiLelang[];
  onTambah?: () => void;
  showTopbar?: boolean;
}

export default function SesiView({
  data,
  onTambah,
  showTopbar = true,
}: SesiViewProps) {
  const { sesi: ctxSesi, deleteSesi } = useDashboardData();
  const toast = useToast();
  const [apiSesi, setApiSesi] = useState<SesiLelang[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SesiLelang | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDeleteSesi = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const id = deleteTarget.id;

    try {
      if (/^\d+$/.test(id)) {
        await api(`/api/seller/auctions/${id}`, { method: "DELETE" });
      }
      setApiSesi((prev) => (prev ? prev.filter((s) => s.id !== id) : prev));
      deleteSesi(id);
      toast(`Sesi lelang #${id} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast(err?.message || "Gagal menghapus sesi lelang.");
    } finally {
      setDeleting(false);
    }
  };

  // Ambil daftar lelang dari database
  useEffect(() => {
    api<{ data: ApiAuction[] }>("/api/auctions?mine=true")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          setApiSesi(r.data.map(toSesiLelang));
        }
      })
      .catch(() => {
        setApiSesi([]);
      });
  }, []);

  const rawList = apiSesi !== null ? apiSesi : (data ?? []);
  const list = rawList.map((s) => {
    const local = ctxSesi.find((c) => c.id === s.id);
    if (!local) return s;
    if (
      local.status === "Selesai" ||
      local.status === "Dibatalkan" ||
      local.bids.length > s.bids.length
    ) {
      return {
        ...s,
        status: local.status,
        bids: local.bids.length >= s.bids.length ? local.bids : s.bids,
        pemenang: local.pemenang ?? s.pemenang,
        bayar: local.bayar ?? s.bayar,
        sisaDetik: local.status === "Selesai" ? 0 : s.sisaDetik,
      };
    }
    return s;
  });

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [grade, setGrade] = useState("");
  const periode = usePeriode();

  const n = (s: StatusSesi) => list.filter(d => d.status === s).length;
  const k = q.toLowerCase();

  const rows = list.filter(
    d =>
      (!status || d.status === status) &&
      (!grade || d.grade === grade) &&
      dalamPeriode(
        ekstrakTanggal(d.jadwal),
        periode.value,
        periode.dari,
        periode.sampai
      ) &&
      [d.produk, d.id].some(v => v.toLowerCase().includes(k))
  );

  const columns: Column<SesiLelang>[] = [
    {
      header: "Produk Lelang",
      cell: r => (
        <div>
          <p className="font-bold text-primary-900">{r.produk}</p>
          <p className="text-xs text-primary-400">
            Grade {r.grade} · ID {r.id}
          </p>
        </div>
      ),
    },
    { header: "Harga Awal", cell: r => rp(r.hargaAwal) },
    {
      header: "Bid Tertinggi",
      cell: r => (
        <b className="text-secondary-700 font-bold">{rp(bidTertinggi(r))}</b>
      ),
    },
    {
      header: "Penawar",
      cell: r => (
        <span className="font-medium text-xs text-primary-700">
          {new Set(r.bids.map(b => b.nama)).size} penawar ({r.bids.length} bid)
        </span>
      ),
    },
    {
      header: "Waktu / Status",
      cell: r =>
        r.status === "Live" ? (
          <b className="text-secondary-600 font-mono text-sm">{hms(r.sisaDetik)}</b>
        ) : (
          <span className="text-xs text-primary-500">{r.jadwal}</span>
        ),
    },
    {
      header: "Status",
      cell: r => <Pill tone={tone[r.status]}>{r.status}</Pill>,
    },
    {
      header: "Aksi",
      cell: r => (
        <div className="flex items-center gap-1.5">
          <Link href={`/lelang/sesi/${r.id}`}>
            <Button
              variant={r.status === "Live" ? "primary" : "outline"}
              className="!px-3.5 !py-1 text-xs font-semibold"
            >
              {r.status === "Live" ? (
                <>
                  <Radio size={13} /> Pantau
                </>
              ) : (
                <>
                  <Eye size={13} /> Detail
                </>
              )}
            </Button>
          </Link>
          <button
            type="button"
            title="Hapus Sesi Lelang"
            onClick={(e) => {
              e.stopPropagation();
              setDeleteTarget(r);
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
      {showTopbar && (
        <Topbar
          title="Daftar Sesi Lelang"
          subtitle="Pantau seluruh sesi lelang: live, terjadwal, draft, dan selesai"
          action={
            onTambah ? (
              <Button variant="gold" onClick={onTambah}>
                <Plus size={16} />
                Tambah Sesi Lelang
              </Button>
            ) : (
              <Link href="/lelang">
                <Button variant="gold">
                  <Plus size={16} />
                  Tambah Sesi Lelang
                </Button>
              </Link>
            )
          }
        />
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          variant="blue"
          label="Sedang Live"
          value={String(n("Live"))}
          note="Sedang berlangsung sekarang"
          icon={Radio}
        />
        <StatCard
          label="Terjadwal"
          value={String(n("Terjadwal"))}
          note="Akan dimulai sesuai jadwal"
          icon={CalendarClock}
        />
        <StatCard
          label="Draft"
          value={String(n("Draft"))}
          note="Belum dipublikasikan"
          icon={FileText}
        />
        <StatCard
          label="Selesai"
          value={String(n("Selesai"))}
          note="Pemenang lelang ditentukan"
          icon={CheckCircle2}
        />
      </div>

      <FilterBar
        total={rows.length}
        periode={periode}
        search={{
          value: q,
          onChange: setQ,
          placeholder: "Cari produk cupang atau ID sesi...",
        }}
        filters={[
          {
            label: "Status",
            value: status,
            onChange: setStatus,
            options: statusList,
          },
          {
            label: "Grade",
            value: grade,
            onChange: setGrade,
            options: [
              { value: "A", label: "Grade A" },
              { value: "B", label: "Grade B" },
              { value: "C", label: "Grade C" },
            ],
          },
        ]}
      />

      <Card className="!p-2">
        <DataTable
          columns={columns}
          rows={rows}
          empty="Belum ada sesi lelang pada filter ini. Klik 'Tambah Sesi Lelang' untuk membuat lelang baru!"
        />
      </Card>

      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Sesi Lelang"
        subtitle={`Konfirmasi penghapusan sesi lelang #${deleteTarget?.id}`}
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
              onClick={confirmDeleteSesi}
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
                  Ya, Hapus Sesi
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-primary-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus data sesi lelang ini? Riwayat tawaran (bid) pada sesi ini juga akan ikut dihapus secara permanen.
          </p>

          {deleteTarget && (
            <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-primary-500">ID Sesi:</span>
                <span className="font-bold text-primary-900">#{deleteTarget.id}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-primary-500 whitespace-nowrap">Produk Lelang:</span>
                <span className="font-semibold text-primary-800 text-right line-clamp-2">
                  {deleteTarget.produk}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-primary-500">Status:</span>
                <Pill tone={tone[deleteTarget.status]}>{deleteTarget.status}</Pill>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-primary-100">
                <span className="text-primary-500">Bid Tertinggi:</span>
                <b className="text-primary-900 font-bold">{rp(bidTertinggi(deleteTarget))}</b>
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
