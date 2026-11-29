"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Home, Printer, Trash2, Truck, Loader2 } from "lucide-react";
import clsx from "clsx";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api, jsonBody, fileUrl } from "@/lib/api";
import type { Pengiriman, StatusKirim } from "@/lib/types";
import StatusBadge from "./StatusBadge";

const stage: Record<StatusKirim, number> = {
  Diproses: 0,
  "Dalam Pengiriman": 1,
  Terlambat: 1,
  Diterima: 2,
};
const steps = [
  {
    label: "Diproses",
    icon: Check,
    done: "Pesanan disiapkan & dikemas",
    wait: "Pesanan sedang disiapkan",
  },
  {
    label: "Dalam Pengiriman",
    icon: Truck,
    done: "Paket dalam perjalanan ke pembeli",
    wait: "Menunggu diserahkan ke kurir",
  },
  {
    label: "Tiba",
    icon: Home,
    done: "Diterima pembeli & dana diteruskan",
    wait: "Menunggu konfirmasi pembeli",
  },
];
const sub = "text-sm font-semibold text-primary-500";

export default function DetailPengirimanModal({
  data,
  onClose,
  onUpdated,
  onDelete,
}: {
  data: Pengiriman | null;
  onClose: () => void;
  onUpdated?: () => void;
  onDelete?: (id: string) => void;
}) {
  const { updatePengiriman, selesaikanPesanan } = useDashboardData();
  const toast = useToast();
  const [kurirInput, setKurirInput] = useState("");
  const [resiInput, setResiInput] = useState("");
  const [statusInput, setStatusInput] = useState<StatusKirim>("Diproses");
  const [saving, setSaving] = useState(false);

  const KURIR_OPSI = [
    "JNE YES",
    "TIKI ONS",
    "J&T Express",
    "Kurir Instant / Sameday",
  ];

  const getResiPrefix = (kurir: string) => {
    if (kurir.startsWith("TIKI")) return "TIKI";
    if (kurir.startsWith("J&T")) return "JNT";
    if (kurir.startsWith("Kurir Instant")) return "INST";
    return "JNE";
  };

  useEffect(() => {
    if (data) {
      setKurirInput(KURIR_OPSI.includes(data.kurir) ? data.kurir : "JNE YES");
      setResiInput(data.resi === "—" ? "" : data.resi);
      setStatusInput(data.status);
    }
  }, [data]);

  if (!data) return null;

  const now = stage[statusInput];

  const handleSimpan = async () => {
    setSaving(true);
    try {
      const cleanId = data.id.replace(/\D/g, "") || data.id;
      const isNumeric = /^\d+$/.test(cleanId);
      const resiTrimmed = resiInput.trim();
      const chosenKurir = kurirInput || "JNE YES";

      if (isNumeric) {
        // Simpan nomor resi & kurir jika diisi atau status diubah menjadi Dalam Pengiriman
        if (resiTrimmed || statusInput === "Dalam Pengiriman") {
          const prefix = getResiPrefix(chosenKurir);
          const finalResi =
            resiTrimmed ||
            `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
          await api(`/api/seller/orders/${cleanId}/ship`, {
            method: "POST",
            body: jsonBody({
              courier: chosenKurir,
              trackingNumber: finalResi,
            }),
          });
        }

        // Tangani update status Selesai atau Diproses
        if (statusInput === "Diterima") {
          await api(`/api/seller/orders/${cleanId}/status`, {
            method: "PATCH",
            body: jsonBody({ status: "COMPLETED" }),
          });
        } else if (statusInput === "Diproses" && !resiTrimmed) {
          await api(`/api/seller/orders/${cleanId}/status`, {
            method: "PATCH",
            body: jsonBody({ status: "PACKING" }),
          });
        }
      }

      if (statusInput === "Diterima") {
        selesaikanPesanan(data.id);
        toast("Pesanan telah selesai! Dana escrow siap dicairkan.");
      } else {
        updatePengiriman(data.id, {
          kurir: kurirInput,
          resi: resiTrimmed || "—",
          status: statusInput,
        });
        toast("Status & info pengiriman berhasil diperbarui di database.");
      }

      if (onUpdated) onUpdated();
      onClose();
    } catch (err: any) {
      toast(err?.message || "Gagal memperbarui info pengiriman.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="max-w-md"
      title="Detail Pengiriman"
      subtitle={`${data.id} · ${data.pembeli}`}
      icon={
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-500">
          <Truck size={18} />
        </div>
      }
      footer={
        <>
          <a
            href={`/label/${data.id.replace(/\D/g, '') || data.id}`}
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="outline">
              <Printer size={16} />
              Cetak Label
            </Button>
          </a>
          {onDelete && (
            <Button
              variant="outline"
              className="!border-red-200 !text-red-600 hover:!bg-red-50"
              disabled={saving}
              onClick={() => {
                onDelete(data.id);
                onClose();
              }}
            >
              <Trash2 size={16} />
              Hapus
            </Button>
          )}
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Tutup
          </Button>
          <Button onClick={handleSimpan} disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Check size={16} />
                Simpan Perubahan
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-primary-100 bg-primary-100">
          {data.fotoUrl ? (
            <img
              src={fileUrl(data.fotoUrl)}
              alt={data.ikan}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-primary-400 text-lg">
              🐟
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-primary-950 truncate">{data.ikan}</p>
          <p className="text-xs text-primary-400">
            Grade {data.grade} · Dikirim {data.tanggalKirim}
          </p>
        </div>
        <StatusBadge status={statusInput} />
      </div>
      <hr className="-mx-5 border-primary-50" />
      <p className={sub}>Informasi Kurir & Status</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Kurir</label>
          <select
            className="input"
            value={kurirInput}
            onChange={e => setKurirInput(e.target.value)}
          >
            {KURIR_OPSI.map(k => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="label !mb-0">Nomor Resi</label>
            <button
              type="button"
              onClick={() => {
                const prefix = getResiPrefix(kurirInput || "JNE YES");
                setResiInput(
                  `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`
                );
              }}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 underline"
            >
              Buat Resi Otomatis
            </button>
          </div>
          <div className="relative">
            <input
              className="input pr-10 font-mono font-bold"
              value={resiInput}
              onChange={e => setResiInput(e.target.value)}
              placeholder="Masukkan nomor resi"
            />
            <button
              type="button"
              aria-label="Salin nomor resi"
              onClick={() =>
                resiInput && navigator.clipboard?.writeText(resiInput)
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-primary-400 hover:text-primary-600"
            >
              <Copy size={15} />
            </button>
          </div>
        </div>
        <div className="col-span-2">
          <label className="label">Status Pengiriman</label>
          <select
            className="input"
            value={statusInput}
            onChange={e => setStatusInput(e.target.value as StatusKirim)}
          >
            <option value="Diproses">Diproses</option>
            <option value="Dalam Pengiriman">Dalam Pengiriman</option>
            <option value="Diterima">Diterima</option>
            <option value="Terlambat">Terlambat</option>
          </select>
        </div>
      </div>
      <hr className="-mx-5 border-primary-50" />
      <p className={sub}>Lacak Pesanan</p>
      <ol>
        {steps.map((s, i) => {
          const done = i <= now;
          return (
            <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
              {i < 2 && (
                <span
                  className={clsx(
                    "absolute bottom-0 left-[11px] top-6 w-0.5",
                    i < now ? "bg-primary-900" : "bg-primary-100"
                  )}
                />
              )}
              <span
                className={clsx(
                  "relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full",
                  done
                    ? "bg-primary-900 text-white"
                    : "border border-primary-100 bg-white text-primary-300"
                )}
              >
                <s.icon size={12} />
              </span>
              <div>
                <p
                  className={clsx(
                    "text-sm font-semibold",
                    !done && "text-primary-400"
                  )}
                >
                  {s.label}
                </p>
                <p className="text-xs text-primary-400">
                  {done ? s.done : s.wait}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}