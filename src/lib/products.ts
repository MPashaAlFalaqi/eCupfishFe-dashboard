import { fileUrl } from "@/lib/api";
import type { Ikan } from "@/lib/types";

export interface ApiMedia {
  id: number;
  type: "PHOTO" | "VIDEO";
  url: string;
  isCover: boolean;
}

export interface ApiProduct {
  id: number;
  name: string;
  category: string;
  categorySlug: string;
  categoryId: number;
  grade: "CONTEST" | "PLAYER" | "PET";
  tier: string | null;
  colorPattern?: string | null;
  aiConfidence?: number | null;
  ageMonths: number | null;
  price: number;
  stock: number;
  sellableStock?: number;
  lowStockThreshold: number;
  autoStatus: boolean;
  strictThreshold?: boolean;
  isLowStock?: boolean;
  status: "AVAILABLE" | "LOW_STOCK" | "SOLD_OUT" | "INACTIVE";
  listed: boolean;
  tankLocation: string | null;
  healthDescription: string | null;
  notes: string | null;
  ratingAvg: number;
  reviewCount: number;
  seller: { id: number; name: string | null };
  media: ApiMedia[];
  createdAt?: string;
}

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  sortOrder: number;
}

export const GRADE_LABEL = {
  CONTEST: "Contest",
  PLAYER: "Player",
  PET: "Pet",
} as const;

/** Map frontend grade A/B/C → backend grade enum */
export const GRADE_TO_BACKEND: Record<string, "CONTEST" | "PLAYER" | "PET"> = {
  A: "CONTEST",
  B: "PLAYER",
  C: "PET",
};

/** Map backend grade enum → frontend grade A/B/C */
export const GRADE_FROM_BACKEND: Record<string, "A" | "B" | "C"> = {
  CONTEST: "A",
  PLAYER: "B",
  PET: "C",
};

export function toIkan(p: ApiProduct): Ikan {
  const status: Ikan["status"] =
    p.status === "AVAILABLE"
      ? "Tersedia"
      : p.status === "LOW_STOCK"
      ? "Menipis"
      : "Habis";

  // Get cover photo URL, fallback to first photo
  const cover = p.media.find((m) => m.isCover && m.type === "PHOTO");
  const firstPhoto = p.media.find((m) => m.type === "PHOTO");
  const fotoMedia = cover || firstPhoto;
  const foto = fotoMedia ? fileUrl(fotoMedia.url) : undefined;

  const videoMedia = p.media.find((m) => m.type === "VIDEO");
  const video = videoMedia ? fileUrl(videoMedia.url) : undefined;

  return {
    id: String(p.id),
    nama: p.name,
    jenis: p.category,
    varian: p.tankLocation ?? GRADE_LABEL[p.grade],
    grade: GRADE_FROM_BACKEND[p.grade] ?? "C",
    usia: p.ageMonths ?? 0,
    stok: p.stock,
    ambangBatas: p.lowStockThreshold,
    otomatis: p.autoStatus,
    kunciAmbang: p.strictThreshold ?? false,
    harga: p.price,
    publish: p.listed,
    status,
    kesehatan: p.healthDescription ?? "",
    warna: p.grade === "CONTEST" ? "gold" : p.grade === "PLAYER" ? "blue" : "navy",
    fotoUrl: foto,
    videoUrl: video,
    categoryId: p.categoryId,
  };
}