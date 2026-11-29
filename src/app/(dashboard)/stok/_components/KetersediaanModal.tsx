"use client";
import { useEffect, useState } from "react";
import { Check, Fish } from "lucide-react";
import Modal from "@/components/Modal";
import Toggle from "@/components/Toggle";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api, jsonBody } from "@/lib/api";
import type { Ikan } from "@/lib/types";

function Suffix({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-primary-400">
        ekor
      </span>
    </div>
  );
}

export default function KetersediaanModal({
  ikan,
  onClose,
}: {
  ikan: Ikan | null;
  onClose: () => void;
}) {
  const dashboardData = useDashboardData();
  const updateIkan = (
    dashboardData as typeof dashboardData & {
      updateIkan?: (id: Ikan["id"], updates: Partial<Ikan>) => void;
    }
  ).updateIkan;
  const toast = useToast();
  const [tersedia, setTersedia] = useState(true);
  const [otomatis, setOtomatis] = useState(true);
  const [stokBaru, setStokBaru] = useState(0);
  const [alasan, setAlasan] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ikan) {
      setTersedia(ikan.status === "Tersedia");
      setStokBaru(ikan.stok);
      setAlasan("");
    }
  }, [ikan]);

  const handleSimpan = async () => {
    if (!ikan) return;
    const statusAkhir = otomatis
      ? stokBaru > 0
        ? "Tersedia"
        : "Habis"
      : tersedia
      ? "Tersedia"
      : "Habis";

    setSaving(true);
    try {
      if (/^\d+$/.test(ikan.id)) {
        await api(`/api/seller/products/${ikan.id}/availability`, {
          method: "PATCH",
          body: jsonBody({
            stock: Math.max(0, stokBaru),
            autoStatus: otomatis,
            status: statusAkhir === "Tersedia" ? "AVAILABLE" : "SOLD_OUT",
            reason: alasan.trim() || undefined,
          }),
        });
      }

      if (updateIkan) {
        updateIkan(ikan.id, {
          stok: Math.max(0, stokBaru),
          status: statusAkhir,
          publish: statusAkhir === "Tersedia",
        });
      }
      toast("Ketersediaan stok diperbarui di database");
      onClose();
    } catch (err: any) {
      toast(err?.message || "Gagal memperbarui ketersediaan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!ikan}
      onClose={onClose}
      title="Atur Ketersediaan Stok"
      subtitle={
        ikan
          ? `${ikan.nama} · ${ikan.varian.split(" · ")[0]} · Grade ${ikan.grade}`
          : ""
      }
      icon={
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-primary-500 to-primary-800 text-white">
          <Fish size={18} />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={handleSimpan} disabled={saving}>
            <Check size={16} />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between gap-4 pb-4">
        <div>
          <p className="font-semibold">Status ketersediaan</p>
          <p className="text-sm text-primary-500">
            Tersedia — tampil ke pembeli & bisa dijadikan sesi lelang
          </p>
        </div>
        <Toggle
          checked={tersedia}
          onChange={setTersedia}
          label="Status ketersediaan"
        />
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-primary-50 pt-4">
        <div>
          <p className="font-semibold">Ikuti jumlah stok otomatis</p>
          <p className="text-sm text-primary-500">
            Saat aktif, status otomatis berubah jadi “Habis” bila stok mencapai 0
            ekor, dan kembali “Tersedia” saat stok ditambah.
          </p>
        </div>
        <Toggle
          checked={otomatis}
          onChange={setOtomatis}
          label="Ikuti jumlah stok otomatis"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Jumlah Stok Saat Ini">
          <Suffix>
            <input
              className="input pr-14"
              type="number"
              min={0}
              value={stokBaru}
              onChange={e => setStokBaru(Number(e.target.value))}
            />
          </Suffix>
        </FormField>
        <FormField label="Ambang Batas “Hampir Habis”">
          <Suffix>
            <input className="input pr-14" type="number" defaultValue={20} />
          </Suffix>
        </FormField>
      </div>
      <FormField label="Alasan perubahan manual (opsional)">
        <textarea
          className="input"
          rows={3}
          placeholder="cth. Sedang dipindahkan ke kolam lain untuk sortasi ulang"
          value={alasan}
          onChange={e => setAlasan(e.target.value)}
        />
      </FormField>
    </Modal>
  );
}