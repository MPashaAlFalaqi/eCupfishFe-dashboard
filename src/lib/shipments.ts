import type { ApiOrder } from "./orders";
import type { Pengiriman, StatusKirim } from "./types";

function formatTanggal(iso: string): string {
  try {
    const d = new Date(iso);
    const bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
    return `${String(d.getDate()).padStart(2, "0")} ${bln[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return "Hari ini";
  }
}

export function resolveGradeLetter(grade?: string | null): string {
  if (!grade) return "A";
  const upper = grade.toUpperCase().trim();
  if (upper.includes("CONTEST")) return "A";
  if (upper.includes("PLAYER")) return "B";
  if (upper.includes("PET")) return "C";
  if (upper.startsWith("GRADE ")) return upper.replace("GRADE ", "").trim();
  if (upper === "A" || upper === "B" || upper === "C") return upper;
  return "A";
}

export function orderToPengiriman(o: ApiOrder): Pengiriman {
  let statusKirim: StatusKirim = "Diproses";
  if (o.status === "SHIPPED") {
    statusKirim = "Dalam Pengiriman";
  } else if (o.status === "COMPLETED") {
    statusKirim = "Diterima";
  }

  const itemUtama = o.items[0];
  const totalQty = o.items.reduce((s, i) => s + i.quantity, 0);

  let namaIkan = itemUtama ? `${itemUtama.productName} · ${totalQty} ekor` : "Ikan Cupang";
  if (o.items.length > 1) {
    namaIkan += ` (+${o.items.length - 1} lainnya)`;
  }

  const mediaList = itemUtama?.product?.media;
  let fotoUrl: string | undefined = undefined;
  if (mediaList && mediaList.length > 0) {
    const cover = mediaList.find((m) => m.isCover) || mediaList[0];
    fotoUrl = cover?.url;
  }

  return {
    id: String(o.id),
    pembeli: o.recipientName || o.buyer?.name || "Pembeli",
    ikan: namaIkan,
    kurir: o.courier || "JNE YES",
    resi: o.trackingNumber || "—",
    grade: resolveGradeLetter(itemUtama?.gradeLabel),
    tanggalKirim: formatTanggal(o.createdAt),
    alamat: o.shippingAddress || "Alamat Pembeli",
    telp: o.recipientPhone || o.buyer?.phoneNumber || "0812-3456-7890",
    berat: Math.max(1, Number((totalQty * 0.25).toFixed(1))),
    status: statusKirim,
    fotoUrl,
  };
}
