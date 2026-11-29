"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import PrintButton from "@/components/PrintButton";
import { api } from "@/lib/api";
import { pengirimanList, pesananList } from "@/lib/mock-data";

// Barcode sederhana (dekoratif) dari karakter nomor resi
function Barcode({ text }: { text: string }) {
  const safeText = text && text.trim() ? text.trim() : "ECUPFISH";
  let x = 0;
  const bars: { x: number; w: number }[] = [];
  for (const ch of safeText) {
    const c = ch.charCodeAt(0);
    const a = 1 + (c % 3);
    const b = 1 + ((c >> 2) % 3);
    bars.push({ x, w: a });
    x += a + b;
  }
  return (
    <svg
      viewBox={`0 0 ${Math.max(x, 40)} 40`}
      preserveAspectRatio="none"
      className="h-14 w-full"
      role="img"
      aria-label={`Barcode ${safeText}`}
    >
      {bars.map((r, i) => (
        <rect key={i} x={r.x} width={r.w} height="40" fill="#041727" />
      ))}
    </svg>
  );
}

interface LabelData {
  id: string;
  pembeli: string;
  telp: string;
  alamat: string;
  pengirim: string;
  pengirimTelp: string;
  pengirimAlamat: string;
  kurir: string;
  resi: string;
  grade: string;
  isi: string;
  berat: number;
}

export default function LabelPage({ params }: { params: { id: string } }) {
  const rawId = decodeURIComponent(params.id);
  const cleanNumericId = rawId.replace(/\D/g, "");

  const [label, setLabel] = useState<LabelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      // 1. Coba muat dari backend database jika terdapat angka id
      if (cleanNumericId) {
        try {
          const res = await api<{ data: any }>(`/api/orders/${cleanNumericId}/invoice`);
          if (res?.data && isMounted) {
            const o = res.data;
            const itemUtama = o.items?.[0];
            const totalQty = (o.items || []).reduce(
              (acc: number, item: any) => acc + (item.quantity || 1),
              0
            );

            let gradeClean = "A";
            if (itemUtama?.gradeLabel) {
              const u = String(itemUtama.gradeLabel).toUpperCase();
              if (u.includes("CONTEST")) gradeClean = "A";
              else if (u.includes("PLAYER")) gradeClean = "B";
              else if (u.includes("PET")) gradeClean = "C";
              else if (u === "A" || u === "B" || u === "C") gradeClean = u;
            }

            const sellerName =
              o.seller?.sellerProfile?.businessName ||
              o.seller?.name ||
              "eCupFish Partner Farm";
            const sellerPhone =
              o.seller?.phoneNumber || "0812-3456-7890";
            const sp = o.seller?.sellerProfile;
            const addrParts = [
              sp?.originAddress?.trim(),
              sp?.location?.trim() &&
              sp.location.trim().toLowerCase() !== (sp.city?.trim() || "").toLowerCase()
                ? sp.location.trim()
                : null,
              sp?.city?.trim(),
              sp?.postalCode?.trim(),
            ].filter(Boolean);
            const sellerAddr =
              addrParts.length > 0
                ? addrParts.join(", ")
                : "Alamat toko belum diatur di Pengaturan";

            const buyerName = o.recipientName || o.buyer?.name || "Pembeli";
            const buyerPhone = o.recipientPhone || o.buyer?.phoneNumber || "—";
            const buyerAddr = o.shippingAddress || "Alamat Pengiriman Pembeli";

            const kurirName = o.shipment?.courierName || "JNE YES";
            const resiNum = o.shipment?.trackingNumber || "—";
            const namaIkan = itemUtama
              ? `${itemUtama.productName} · ${totalQty} ekor`
              : "Ikan Cupang Hias";

            setLabel({
              id: o.orderCode || `#${o.id}`,
              pembeli: buyerName,
              telp: buyerPhone,
              alamat: buyerAddr,
              pengirim: sellerName,
              pengirimTelp: sellerPhone,
              pengirimAlamat: sellerAddr,
              kurir: kurirName,
              resi: resiNum,
              grade: gradeClean,
              isi: namaIkan,
              berat: Math.max(1, Number((totalQty * 0.25).toFixed(1))),
            });
            setLoading(false);
            return;
          }
        } catch {
          // Lanjut ke fallback mock data jika backend tidak menemukan
        }
      }

      // 2. Fallback ke mock-data (misal #KIRIM-01 atau jika offline)
      const targetId = rawId.startsWith("#") ? rawId : `#${rawId}`;
      const foundKirim = pengirimanList.find(
        x => x.id === targetId || (cleanNumericId && x.id.replace(/\D/g, "") === cleanNumericId)
      );
      const foundPesanan = pesananList.find(
        x => x.id === targetId || (cleanNumericId && x.id.replace(/\D/g, "") === cleanNumericId)
      );

      if (isMounted) {
        if (foundKirim) {
          setLabel({
            id: foundKirim.id,
            pembeli: foundKirim.pembeli,
            telp: foundKirim.telp,
            alamat: foundKirim.alamat,
            pengirim: "Betta Farm Kediri",
            pengirimTelp: "0812-3456-7890",
            pengirimAlamat: "Jl. Mina Raya No. 8, Mojoroto, Kediri 64112",
            kurir: foundKirim.kurir,
            resi: foundKirim.resi,
            grade: foundKirim.grade || "A",
            isi: foundKirim.ikan,
            berat: foundKirim.berat,
          });
        } else if (foundPesanan) {
          setLabel({
            id: foundPesanan.id,
            pembeli: foundPesanan.pembeli,
            telp: "0812-3456-7890",
            alamat: foundPesanan.alamat,
            pengirim: "Betta Farm Kediri",
            pengirimTelp: "0812-3456-7890",
            pengirimAlamat: "Jl. Mina Raya No. 8, Mojoroto, Kediri 64112",
            kurir: "JNE YES",
            resi: "—",
            grade: "A",
            isi: `${foundPesanan.ikan} · ${foundPesanan.jumlah} ekor`,
            berat: Math.max(1, Number((foundPesanan.jumlah * 0.25).toFixed(1))),
          });
        } else {
          setErrorMsg(`Data pengiriman pesanan (${rawId}) tidak ditemukan.`);
        }
        setLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [cleanNumericId, rawId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          <p className="text-sm font-medium text-primary-600">Memuat label pengiriman...</p>
        </div>
      </main>
    );
  }

  if (errorMsg || !label) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-surface p-6">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-500" />
          <h2 className="text-lg font-bold text-primary-950">Label Tidak Ditemukan</h2>
          <p className="mt-2 text-sm text-primary-600">
            {errorMsg || "Data pengiriman tidak tersedia di sistem."}
          </p>
          <Link
            href="/pengiriman"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-900 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-800 transition"
          >
            <ArrowLeft size={16} /> Kembali ke Pengiriman
          </Link>
        </div>
      </main>
    );
  }

  const kodeBarcode = label.resi !== "—" ? label.resi : label.id.replace("#", "");

  return (
    <main className="min-h-screen bg-surface p-6 print:bg-white print:p-0">
      <style>{"@page { size: 100mm 150mm; margin: 0 }"}</style>

      {/* Navigasi layar normal (disembunyikan saat cetak) */}
      <div className="mx-auto mb-4 flex max-w-[100mm] items-center justify-between print:hidden">
        <Link
          href="/pengiriman"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:text-primary-950 transition"
        >
          <ArrowLeft size={14} /> Kembali ke Pengiriman
        </Link>
        <PrintButton label="Cetak Label" />
      </div>

      {/* Format Fisik Label Pengiriman Standar (100mm x 150mm) */}
      <section className="mx-auto flex h-[150mm] w-[100mm] flex-col border-2 border-primary-950 bg-white p-3 text-[11px] leading-snug print:mx-0 print:border-0 shadow-md print:shadow-none">
        {/* Header Label */}
        <header className="flex items-center justify-between border-b-2 border-primary-950 pb-2">
          <p className="text-base font-extrabold tracking-tight">
            eCup<span className="text-secondary-600">Fish</span>
          </p>
          <div className="text-right">
            <span className="inline-block rounded bg-primary-950 px-2 py-0.5 text-xs font-bold text-white uppercase tracking-wider">
              {label.kurir}
            </span>
          </div>
        </header>

        {/* Barcode & No Resi */}
        <div className="py-2">
          <Barcode text={kodeBarcode} />
          <p className="text-center font-mono text-sm font-extrabold tracking-wider text-primary-950 mt-1">
            {label.resi === "—" ? "BELUM ADA RESI" : label.resi}
          </p>
        </div>

        {/* Penerima & Pengirim */}
        <div className="grid flex-1 grid-rows-2 gap-2 my-1">
          {/* Box Penerima */}
          <div className="border border-primary-950 p-2.5 rounded-sm flex flex-col justify-between">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-primary-500">
                Penerima
              </p>
              <p className="text-sm font-bold text-primary-950 leading-tight mt-0.5">
                {label.pembeli}
              </p>
              <p className="text-[11px] font-medium text-primary-800">{label.telp}</p>
            </div>
            <p className="text-[10px] text-primary-900 leading-tight mt-1 line-clamp-3">
              {label.alamat}
            </p>
          </div>

          {/* Box Pengirim */}
          <div className="border border-primary-950 p-2.5 rounded-sm flex flex-col justify-between bg-slate-50/50">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-primary-500">
                Pengirim
              </p>
              <p className="text-xs font-bold text-primary-950 leading-tight mt-0.5">
                {label.pengirim}
              </p>
              <p className="text-[11px] text-primary-800">{label.pengirimTelp}</p>
            </div>
            <p className="text-[10px] text-primary-800 leading-tight mt-1 line-clamp-2">
              {label.pengirimAlamat}
            </p>
          </div>
        </div>

        {/* Info Paket (Isi, Berat, ID Pesanan) */}
        <div className="mt-1 grid grid-cols-3 border border-primary-950 text-center">
          <div className="border-r border-primary-950 p-1.5">
            <p className="text-[9px] uppercase font-bold text-primary-600">Isi Paket</p>
            <p className="font-bold text-primary-950 truncate px-1 text-[10px]" title={label.isi}>
              {label.isi}
            </p>
          </div>
          <div className="border-r border-primary-950 p-1.5">
            <p className="text-[9px] uppercase font-bold text-primary-600">Berat</p>
            <p className="font-bold text-primary-950">{label.berat} kg</p>
          </div>
          <div className="p-1.5">
            <p className="text-[9px] uppercase font-bold text-primary-600">No. Pesanan</p>
            <p className="font-mono font-bold text-primary-950">{label.id}</p>
          </div>
        </div>

        {/* Warning Banner Khusus Ikan Hidup */}
        <div className="mt-2 bg-primary-950 py-1.5 text-center text-[10px] font-black uppercase tracking-wider text-white">
          ⚠️ Ikan Hidup · Jangan Dibanting · Jangan Ditumpuk
        </div>
      </section>
    </main>
  );
}
