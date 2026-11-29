"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import PrintButton from "@/components/PrintButton";
import { rp } from "@/lib/format";
import { api } from "@/lib/api";

interface InvoiceData {
  id: number;
  orderCode: string;
  status: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  subtotal: number;
  shippingCost: number;
  guaranteeFee: number;
  discount: number;
  grandTotal: number;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  items: {
    id: number;
    productName: string;
    gradeLabel: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  buyer: {
    id: number;
    name: string;
    email: string;
    phoneNumber?: string | null;
  };
  seller: {
    id: number;
    name: string;
    sellerProfile?: {
      businessName: string;
    } | null;
  };
  payments?: {
    id: number;
    midtransOrderId: string;
    paymentType: string | null;
    paidAt: string | null;
  }[];
}

function formatInvoiceGrade(grade?: string | null): string {
  if (!grade) return "Grade A";
  const upper = grade.toUpperCase().trim();
  if (upper.includes("CONTEST")) return "Grade A";
  if (upper.includes("PLAYER")) return "Grade B";
  if (upper.includes("PET")) return "Grade C";
  if (upper === "A" || upper === "B" || upper === "C") return `Grade ${upper}`;
  if (upper.startsWith("GRADE ")) return grade;
  return `Grade ${grade}`;
}

export default function InvoicePage({ params }: { params: { id: string } }) {
  const orderId = params.id.replace("#", "");
  const [order, setOrder] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    api<{ data: InvoiceData }>(`/api/orders/${orderId}/invoice`)
      .then((res) => {
        if (res?.data) {
          setOrder(res.data);
        }
      })
      .catch((err: any) => {
        setErrorMsg(
          err.message ||
            "Invoice hanya dapat diakses setelah pesanan berstatus PAID (Lunas)."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [orderId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface p-6">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
          <p className="mt-3 text-sm text-primary-500">Memuat invoice pesanan...</p>
        </div>
      </main>
    );
  }

  // Jika pembayaran belum PAID
  if (errorMsg || (order && order.status === "PENDING_PAYMENT")) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface p-6">
        <article className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-lg font-bold text-primary-900">
            Invoice Belum Tersedia
          </h2>
          <p className="mt-2 text-sm text-primary-600 leading-relaxed">
            {errorMsg ||
              "Invoice pesanan dibuat dari data transaksi database dan hanya bisa diterbitkan setelah pembayaran diverifikasi dan berstatus PAID (Lunas)."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/pesanan"
              className="inline-flex items-center gap-2 rounded-xl bg-primary-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-900 transition"
            >
              <ArrowLeft size={16} /> Kembali ke Pesanan
            </Link>
          </div>
        </article>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface p-6">
        <div className="text-center">
          <p className="font-semibold text-primary-800">Pesanan tidak ditemukan.</p>
          <Link href="/pesanan" className="mt-2 inline-block text-sm text-primary-600 underline">
            Kembali ke Pesanan
          </Link>
        </div>
      </main>
    );
  }

  const latestPayment = order.payments?.[0];
  const sellerName = order.seller.sellerProfile?.businessName || order.seller.name;

  return (
    <main className="min-h-screen bg-surface p-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between print:hidden">
        <Link
          href="/pembayaran"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-800"
        >
          <ArrowLeft size={16} /> Kembali ke Pembayaran
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-3xl rounded-card bg-white p-6 shadow-card sm:p-10 print:rounded-none print:shadow-none">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-primary-100 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-800 font-black text-amber-400 text-xl shadow-sm">
              eC
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight text-primary-900">
                eCup<span className="text-amber-500">Fish</span>
              </p>
              <p className="text-xs text-primary-500">
                Official Livestock Marketplace & Auction
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5 text-emerald-600 font-bold text-sm mb-1">
              <CheckCircle2 size={16} /> LUNAS (PAID)
            </div>
            <p className="text-2xl font-black tracking-wider text-primary-800">
              INVOICE
            </p>
            <p className="text-xs font-mono text-primary-500">
              INV/{order.orderCode}
            </p>
            <p className="text-xs text-primary-400">
              {order.paidAt
                ? new Date(order.paidAt).toLocaleString("id-ID")
                : new Date(order.createdAt).toLocaleString("id-ID")}
            </p>
          </div>
        </header>

        {/* Informasi Pihak */}
        <section className="grid gap-6 py-6 text-sm sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary-400">
              Penerbit (Penjual / Peternak)
            </p>
            <p className="font-bold text-primary-900 text-base">{sellerName}</p>
            <p className="text-xs text-primary-500">Mitra Resmi Budidaya eCupFish</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary-400">
              Kepada (Pembeli)
            </p>
            <p className="font-bold text-primary-900 text-base">
              {order.recipientName || order.buyer?.name}
            </p>
            <p className="text-primary-600 text-xs mt-0.5">
              {order.recipientPhone} • {order.buyer?.email || "pembeli@ecupfish.com"}
            </p>
            <p className="text-primary-500 text-xs mt-1 leading-relaxed">
              {order.shippingAddress}
            </p>
          </div>
        </section>

        {/* Tabel Rincian Produk */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-y border-primary-100 bg-primary-50/70 text-xs uppercase tracking-wide text-primary-600">
                <th className="px-3 py-2.5">Produk Ikan</th>
                <th className="px-3 py-2.5">Grade</th>
                <th className="px-3 py-2.5 text-right">Jumlah</th>
                <th className="px-3 py-2.5 text-right">Harga Satuan</th>
                <th className="px-3 py-2.5 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.id} className="border-b border-primary-50">
                  <td className="px-3 py-3 font-semibold text-primary-900">
                    {it.productName}
                  </td>
                  <td className="px-3 py-3 text-xs text-primary-600 font-medium">
                    {formatInvoiceGrade(it.gradeLabel)}
                  </td>
                  <td className="px-3 py-3 text-right text-primary-700">
                    {it.quantity} ekor
                  </td>
                  <td className="px-3 py-3 text-right text-primary-700">
                    {rp(it.unitPrice)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-primary-900">
                    {rp(it.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rincian Biaya */}
        <dl className="ml-auto mt-6 w-80 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-primary-500">Subtotal Ikan</dt>
            <dd className="font-medium">{rp(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-primary-500">Ongkos Kirim Ekspres</dt>
            <dd className="font-medium">{rp(order.shippingCost)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-primary-500">Garansi & Packing Oksigen</dt>
            <dd className="font-medium">{rp(order.guaranteeFee)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <dt>Diskon</dt>
              <dd>- {rp(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-primary-200 pt-2.5 text-base font-bold text-primary-900">
            <dt>Total Pembayaran</dt>
            <dd className="text-lg text-primary-900">{rp(order.grandTotal)}</dd>
          </div>
        </dl>

        {/* Footer Payment & Warranty */}
        <footer className="mt-8 grid gap-6 border-t border-primary-100 pt-6 text-xs text-primary-600 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-primary-400">
              Metode Pembayaran
            </p>
            <p className="font-bold text-primary-900 text-sm">
              {latestPayment?.paymentType
                ? latestPayment.paymentType.toUpperCase().replace("_", " ")
                : order.paymentMethod || "Midtrans Payment Gateway"}
            </p>
            {latestPayment && (
              <p className="font-mono text-[11px] text-primary-400 mt-0.5">
                Ref ID: {latestPayment.midtransOrderId}
              </p>
            )}
            <p className="mt-1 text-emerald-600 font-semibold">
              Status: Terverifikasi Lunas (PAID)
            </p>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-primary-400">
              Jaminan & Proteksi Ikan Hidup
            </p>
            <p className="leading-relaxed text-primary-500">
              Ikan dikemas dengan double packing beroksigen & box styrofoam. Garansi
              100% Dead On Arrival (DOA) berlaku dengan mengunggah video unboxing utuh
              melalui aplikasi eCupFish dalam 24 jam setelah paket diterima.
            </p>
          </div>
        </footer>
      </article>
    </main>
  );
}
