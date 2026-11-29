"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, FileDown, FileText, Trash2, X } from "lucide-react";
import Modal from "@/components/Modal";
import { Button, Pill } from "@/components/ui";
import { rp } from "@/lib/format";
import type { Pesanan, StatusPesanan } from "@/lib/types";
import { tone } from "./PesananView";

export default function DetailPesananModal({
  data,
  onClose,
  onStatus,
  onDelete,
}: {
  data: Pesanan | null;
  onClose: () => void;
  onStatus: (id: string, s: StatusPesanan, resi?: string, kurir?: string) => void;
  onDelete?: (id: string) => void;
}) {
  const [resi, setResi] = useState("");
  const [kurir, setKurir] = useState("JNE YES");
  if (!data) return null;

  const cleanOrderId = data.id.startsWith("#") ? data.id.slice(1) : data.id;
  const sub = data.hargaSatuan * data.jumlah;
  const total = data.total ?? (sub + data.ongkir + (data.biayaGaransi ?? 0));
  const go = (s: StatusPesanan) => {
    onStatus(data.id, s, resi, kurir);
    setResi("");
    onClose();
  };

  const danger = "!border-red-200 !text-red-600 hover:!bg-red-50";
  const footer = (
    <>
      {data.status === "Menunggu Bayar" && (
        <>
          <Button
            variant="outline"
            className={danger}
            onClick={() => go("Dibatalkan")}
          >
            <X size={16} />
            Batalkan
          </Button>
          <Button onClick={() => go("Dibayar")}>
            <Check size={16} />
            Konfirmasi Bayar
          </Button>
        </>
      )}
      {data.status === "Dibayar" && (
        <>
          <Button
            variant="outline"
            className={danger}
            onClick={() => go("Dibatalkan")}
          >
            Tolak
          </Button>
          <Button onClick={() => go("Dikemas")}>
            <Check size={16} />
            Terima & Kemas
          </Button>
        </>
      )}
      {data.status === "Dikemas" && (
        <Button
          disabled={!resi.trim()}
          onClick={() => go("Dikirim")}
        >
          <Check size={16} />
          Tandai Dikirim
        </Button>
      )}
      {data.status === "Dikirim" && (
        <>
          <Link href="/pengiriman">
            <Button variant="outline">Lihat Pengiriman</Button>
          </Link>
          <Button onClick={() => go("Selesai")}>
            <Check size={16} />
            Konfirmasi Tiba & Selesai
          </Button>
        </>
      )}
      {data.status !== "Dibatalkan" && (
        <a href={`/invoice/${cleanOrderId}`} target="_blank" rel="noreferrer">
          <Button variant="outline">
            <FileDown size={16} />
            Invoice
          </Button>
        </a>
      )}
      {onDelete && (
        <Button
          variant="outline"
          className="!border-red-200 !text-red-600 hover:!bg-red-50"
          onClick={() => {
            onDelete(data.id);
            onClose();
          }}
        >
          <Trash2 size={16} />
          Hapus
        </Button>
      )}
      <Button variant="outline" onClick={onClose}>
        Tutup
      </Button>
    </>
  );

  const rows: [string, string][] = [
    ["Harga satuan", rp(data.hargaSatuan)],
    [`Subtotal (${data.jumlah} ekor)`, rp(sub)],
    ["Ongkos kirim", data.ongkir ? rp(data.ongkir) : "Gratis"],
  ];
  if (data.biayaGaransi && data.biayaGaransi > 0) {
    rows.push(["Garansi & Proteksi Oksigen", rp(data.biayaGaransi)]);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="max-w-md"
      title="Detail Pesanan"
      subtitle={`${data.id} · ${data.tanggal}`}
      icon={
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-500">
          <FileText size={18} />
        </div>
      }
      footer={footer}
    >
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 shrink-0 rounded-xl bg-primary-200" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{data.ikan}</p>
          <p className="text-xs text-primary-400">
            {data.jumlah} ekor · {data.sumber}
          </p>
        </div>
        <Pill tone={tone[data.status]}>{data.status}</Pill>
      </div>
      <hr className="-mx-5 border-primary-50" />
      <div>
        <p className="text-sm font-semibold text-primary-500">Pembeli</p>
        <p className="mt-1 font-medium">{data.pembeli}</p>
        <p className="text-sm text-primary-500">{data.alamat}</p>
      </div>
      <hr className="-mx-5 border-primary-50" />
      <div>
        <p className="mb-2 text-sm font-semibold text-primary-500">
          Rincian Pembayaran · {data.metode}
        </p>
        <dl className="space-y-1.5 text-sm">
          {rows.map(([a, b]) => (
            <div key={a} className="flex justify-between">
              <dt className="text-primary-500">{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-primary-50 pt-2 font-bold">
            <dt>Total</dt>
            <dd>{rp(total)}</dd>
          </div>
        </dl>
      </div>
      {data.status === "Dikemas" && (
        <>
          <hr className="-mx-5 border-primary-50" />
          <div className="space-y-3">
            <div>
              <label className="label">Pilihan Kurir Khusus Ikan</label>
              <select
                className="input"
                value={kurir}
                onChange={(e) => setKurir(e.target.value)}
              >
                <option value="JNE YES">JNE YES (Yakin Esok Sampai · 1 Hari)</option>
                <option value="TIKI ONS">TIKI ONS (Over Night Service · 1 Hari)</option>
                <option value="J&T Express">J&T Express (Reguler · 2-3 Hari)</option>
                <option value="Kurir Instant / Sameday">Kurir Instant / Sameday (3-6 Jam)</option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label !mb-0">Nomor Resi Pengiriman</label>
                <button
                  type="button"
                  onClick={() => {
                    const prefix = kurir.startsWith("TIKI")
                      ? "TIKI"
                      : kurir.startsWith("J&T")
                        ? "JNT"
                        : kurir.startsWith("Kurir Instant")
                          ? "INST"
                          : "JNE";
                    setResi(
                      `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`
                    );
                  }}
                  className="text-xs font-semibold text-primary-600 hover:text-primary-800 underline"
                >
                  Buat Resi Otomatis
                </button>
              </div>
              <input
                className="input font-mono font-bold"
                value={resi}
                onChange={e => setResi(e.target.value)}
                placeholder="Contoh: JNE-928192-34"
              />
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}