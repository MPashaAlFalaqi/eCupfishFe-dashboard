import type { Bid, SesiLelang, StatusSesi } from "./types";
import { GRADE_FROM_BACKEND } from "./products";
import { fileUrl } from "./api";

export interface ApiAuctionBid {
  id: number;
  amount: number;
  createdAt: string;
  bidder: {
    id: number;
    name: string;
  };
}

export interface ApiAuctionProduct {
  id: number;
  name: string;
  grade: "CONTEST" | "PLAYER" | "PET";
  tier?: string | null;
  stock: number;
  media?: { url: string; isCover: boolean; type?: "PHOTO" | "VIDEO" }[];
  category?: { name: string };
}

export interface ApiAuction {
  id: number;
  auctionCode: string;
  sellerId: number;
  productId: number;
  quantity: number;
  startPrice: number;
  bidIncrement: number;
  currentPrice: number;
  status: "DRAFT" | "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  startsAt: string;
  endsAt: string;
  product: ApiAuctionProduct;
  winner?: { id: number; name: string } | null;
  bids: ApiAuctionBid[];
  seller?: {
    sellerProfile?: {
      businessName?: string;
    };
  };
}

const STATUS_MAP_BACKEND: Record<string, StatusSesi> = {
  LIVE: "Live",
  SCHEDULED: "Terjadwal",
  DRAFT: "Draft",
  ENDED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const STATUS_MAP_TO_BACKEND: Record<StatusSesi, string> = {
  Live: "LIVE",
  Terjadwal: "SCHEDULED",
  Draft: "DRAFT",
  Selesai: "ENDED",
  Dibatalkan: "CANCELLED",
};

function formatWaktuBid(iso: string): string {
  try {
    const d = new Date(iso);
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 1) return "Baru saja";
    if (diffMin < 60) return `${diffMin} menit lalu`;
    return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "Baru saja";
  }
}

function formatJadwal(startsAt: string, endsAt: string, status: StatusSesi): string {
  if (status === "Live") return "Mulai sekarang";
  if (status === "Draft") return "Draft · Belum dijadwalkan";
  try {
    const s = new Date(startsAt);
    return `${s.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · ${s.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
  } catch {
    return "Terjadwal";
  }
}

export function toSesiLelang(a: ApiAuction): SesiLelang {
  const statusFrontend = STATUS_MAP_BACKEND[a.status] ?? "Live";
  const now = Date.now();
  const endMs = new Date(a.endsAt).getTime();
  const sisaDetik = statusFrontend === "Live" ? Math.max(0, Math.floor((endMs - now) / 1000)) : 0;

  const mappedBids: Bid[] = (a.bids || []).map((b) => ({
    nama: b.bidder?.name || "Anonim",
    jumlah: b.amount,
    waktu: formatWaktuBid(b.createdAt),
  }));

  const gradeHuruf = (a.product?.tier ?? GRADE_FROM_BACKEND[a.product?.grade] ?? "A") as string;

  const cover = a.product?.media?.find((m) => m.isCover && m.type !== "VIDEO");
  const firstPhoto = a.product?.media?.find((m) => m.type === "PHOTO" || !m.type);
  const videoMedia = a.product?.media?.find((m) => m.type === "VIDEO");
  const fotoUrl = cover ? fileUrl(cover.url) : firstPhoto ? fileUrl(firstPhoto.url) : undefined;
  const videoUrl = videoMedia ? fileUrl(videoMedia.url) : undefined;

  return {
    id: String(a.id),
    produk: a.product?.name ?? `Lelang #${a.auctionCode}`,
    grade: gradeHuruf,
    hargaAwal: a.startPrice,
    kelipatan: a.bidIncrement,
    status: statusFrontend,
    sisaDetik,
    jadwal: formatJadwal(a.startsAt, a.endsAt, statusFrontend),
    bids: mappedBids,
    pemenang: a.winner?.name,
    bayar: a.winner ? (a.status === "ENDED" ? "Menunggu Bayar" : undefined) : undefined,
    fotoUrl,
    videoUrl,
  };
}
