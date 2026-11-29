import type { Pesanan, StatusPesanan } from "./types";

export interface ApiOrderItem {
  id: number;
  productId: number;
  productName: string;
  gradeLabel: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product?: {
    id: number;
    name: string;
    media?: Array<{ id: number; url: string; isCover?: boolean }>;
  };
}

export interface ApiOrder {
  id: number;
  orderCode: string;
  buyerId: number;
  sellerId: number;
  source: "DIRECT" | "AUCTION";
  status: "PENDING_PAYMENT" | "PAID" | "PACKING" | "SHIPPED" | "COMPLETED" | "CANCELLED";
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
  courier?: string | null;
  trackingNumber?: string | null;
  createdAt: string;
  items: ApiOrderItem[];
  buyer?: {
    id: number;
    name: string;
    phoneNumber?: string | null;
  };
}

export const ORDER_STATUS_FROM_BACKEND: Record<string, StatusPesanan> = {
  PENDING_PAYMENT: "Menunggu Bayar",
  PAID: "Dibayar",
  PACKING: "Dikemas",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const ORDER_STATUS_TO_BACKEND: Record<string, string> = {
  "Menunggu Bayar": "PENDING_PAYMENT",
  "Dibayar": "PAID",
  "Dikemas": "PACKING",
  "Dikirim": "SHIPPED",
  "Selesai": "COMPLETED",
  "Dibatalkan": "CANCELLED",
};

function formatTanggal(iso: string): string {
  try {
    const d = new Date(iso);
    const bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
    return `${String(d.getDate()).padStart(2, "0")} ${bln[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return "Hari ini";
  }
}

export function toPesanan(o: ApiOrder): Pesanan {
  const status = ORDER_STATUS_FROM_BACKEND[o.status] ?? "Menunggu Bayar";
  const itemUtama = o.items[0];
  const totalQty = o.items.reduce((sum, item) => sum + item.quantity, 0);

  let namaIkan = itemUtama ? itemUtama.productName : "Ikan Cupang";
  if (o.items.length > 1) {
    namaIkan += ` (+${o.items.length - 1} lainnya)`;
  }

  const hargaSatuan = itemUtama ? itemUtama.unitPrice : o.subtotal;

  return {
    id: String(o.id), // ID database numerik
    pembeli: o.recipientName || o.buyer?.name || "Pembeli",
    alamat: o.shippingAddress || "Alamat Pembeli",
    ikan: namaIkan,
    jumlah: totalQty || 1,
    hargaSatuan,
    ongkir: o.shippingCost,
    biayaGaransi: o.guaranteeFee,
    total: o.grandTotal,
    sumber: o.source === "AUCTION" ? "Lelang" : "Beli langsung",
    metode: o.paymentMethod || "Transfer Bank",
    tanggal: formatTanggal(o.createdAt),
    status,
    createdAt: o.createdAt,
  };
}

export function deduplicatePesanan(pesananList: Pesanan[]): Pesanan[] {
  if (!Array.isArray(pesananList)) return [];
  const seenId = new Set<string>();
  const seenAuctionKey = new Set<string>();

  return pesananList.filter((p) => {
    // 1. Cek duplikasi berdasarkan ID
    const idKey = String(p.id ?? "").trim();
    if (idKey && seenId.has(idKey)) {
      return false;
    }

    // 2. Cek duplikasi jika pesanan lelang memiliki produk, pembeli, dan nominal sama
    if (p.sumber === "Lelang") {
      const auctionKey = `${(p.ikan || "").trim().toLowerCase()}_${(p.pembeli || "").trim().toLowerCase()}_${p.hargaSatuan}_${p.jumlah}`;
      if (seenAuctionKey.has(auctionKey)) {
        return false;
      }
      seenAuctionKey.add(auctionKey);
    }

    if (idKey) seenId.add(idKey);
    return true;
  });
}
