"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type {
  Bid,
  Ikan,
  Klaim,
  Notif,
  Pembayaran,
  Pengiriman,
  Pesanan,
  SesiLelang,
  StatusKirim,
  StatusKlaim,
  StatusPesanan,
  Ulasan,
} from "@/lib/types";
import { getSocket } from "@/lib/socket";
import { api, jsonBody } from "@/lib/api";
import { toIkan, type ApiProduct } from "@/lib/products";
import { toPesanan, deduplicatePesanan, type ApiOrder } from "@/lib/orders";
import { orderToPengiriman } from "@/lib/shipments";
import { toSesiLelang, type ApiAuction } from "@/lib/auctions";

const CHANNEL_NAME = "ecupfish_realtime_bus";

function formatTanggalHariIni() {
  const d = new Date();
  const bln = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agt",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${String(d.getDate()).padStart(2, "0")} ${bln[d.getMonth()]} ${d.getFullYear()}`;
}

export interface PengeluaranOperasional {
  id: string;
  tanggal: string;
  kategori: string;
  jumlah: number;
}

interface DashboardState {
  ikan: Ikan[];
  pesanan: Pesanan[];
  pengiriman: Pengiriman[];
  pembayaran: Pembayaran[];
  klaim: Klaim[];
  sesi: SesiLelang[];
  ulasan: Ulasan[];
  notif: Notif[];
  rekening: string[];
  pengeluaran: PengeluaranOperasional[];
}

function buildInitialState(): DashboardState {
  return {
    ikan: [],
    pesanan: [],
    pengiriman: [],
    pembayaran: [],
    klaim: [],
    sesi: [],
    ulasan: [],
    notif: [],
    rekening: ["BCA - 1234567890 (PT eCupFish Indonesia)"],
    pengeluaran: [],
  };
}

interface DashboardContextValue extends DashboardState {
  isRealtimeActive: boolean;
  setIkan: Dispatch<SetStateAction<Ikan[]>>;
  addIkan: (item: Ikan) => void;
  updateIkan: (id: string, patch: Partial<Ikan>) => void;
  deleteIkan: (id: string) => void;
  addSesi: (item: SesiLelang) => void;
  updateSesi: (id: string, patch: Partial<SesiLelang>) => void;
  deleteSesi: (id: string) => void;
  addBid: (sesiId: string, bid: { nama: string; jumlah: number; waktu?: string }) => void;
  selesaikanSesi: (sesiId: string, customWinner?: { nama: string; jumlah: number }) => void;
  updateStatusPesanan: (id: string, status: StatusPesanan, resi?: string) => void;
  konfirmasiBayarPesanan: (pesananId: string) => void;
  kirimPesanan: (pesananId: string, resi: string, kurir?: string) => void;
  selesaikanPesanan: (pesananId: string) => void;
  updatePengiriman: (id: string, patch: Partial<Pengiriman>) => void;
  deletePengiriman: (id: string) => void;
  updateKlaim: (
    id: string,
    status: StatusKlaim,
    payload?: { resolutionType?: string; approvedAmount?: number; sellerNote?: string }
  ) => void;
  tarikSaldo: (nominal: number, rekeningTujuan: string) => boolean;
  setUlasan: Dispatch<SetStateAction<Ulasan[]>>;
  setNotif: Dispatch<SetStateAction<Notif[]>>;
  setRekening: Dispatch<SetStateAction<string[]>>;
  resetSemuaData: () => void;
  setSemuaDataNol: () => void;
}

const DashboardDataContext = createContext<DashboardContextValue | null>(null);

export function claimToKlaim(c: any): Klaim {
  let statusKlaim: StatusKlaim = "Pending";
  if (c.status === "APPROVED") statusKlaim = "Disetujui";
  else if (c.status === "REJECTED") statusKlaim = "Ditolak";

  const totalQty =
    (c.order?.items || []).reduce(
      (s: number, i: any) => s + (i.quantity || 1),
      0
    ) || 1;
  const itemUtama = c.order?.items?.[0];
  const namaIkan = itemUtama
    ? `${itemUtama.productName} · ${totalQty} ekor`
    : "Ikan Cupang Hias";

  let batasStr: string | undefined = undefined;
  if (c.deadlineAt) {
    const diff = new Date(c.deadlineAt).getTime() - Date.now();
    if (diff > 0) {
      const jam = Math.floor(diff / (1000 * 3600));
      batasStr = `${Math.max(1, jam)} jam lagi`;
    } else {
      batasStr = "Waktu habis";
    }
  }

  return {
    id: String(c.id),
    pembeli: c.buyer?.name || "Pembeli",
    ikan: namaIkan,
    tanggal: c.createdAt
      ? new Date(c.createdAt).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : formatTanggalHariIni(),
    alasan: c.reason || "Ikan mati saat unboxing",
    status: statusKlaim,
    pesanan: c.order?.orderCode || `#${c.orderId}`,
    bermasalah: c.affectedQty || 1,
    total: totalQty,
    nilai: c.claimValue || 0,
    batas: batasStr,
    videoUrl: c.videoUrl,
    sellerNote: c.sellerNote,
    resolutionType: c.resolutionType,
    approvedAmount: c.approvedAmount,
  };
}

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DashboardState>(buildInitialState);
  const [isRealtimeActive, setIsRealtimeActive] = useState<boolean>(true);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const isSyncingFromExternal = useRef<boolean>(false);

  // Bersihkan cache localStorage lama dan sinkronkan langsung dengan database backend
  useEffect(() => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("ecupfish_dashboard_")) localStorage.removeItem(k);
      });
    } catch {}

    // Sinkronkan data riil dari database MySQL saat inisialisasi
    api<{ data: ApiProduct[] }>("/api/seller/products?limit=100")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          setState((prev) => ({ ...prev, ikan: r.data.map(toIkan) }));
        }
      })
      .catch(() => {});

    api<{ data: ApiOrder[] }>("/api/seller/orders?limit=100")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          const pesananBaru = deduplicatePesanan(r.data.map(toPesanan));
          const pengirimanBaru = r.data
            .filter((o) => ["PAID", "PACKING", "SHIPPED", "COMPLETED"].includes(o.status))
            .map(orderToPengiriman);
          setState((prev) => ({
            ...prev,
            pesanan: deduplicatePesanan([...pesananBaru, ...prev.pesanan]),
            pengiriman: pengirimanBaru,
          }));
        }
      })
      .catch(() => {});

    api<{ data: ApiAuction[] }>("/api/auctions?mine=true")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          const backendList = r.data.map(toSesiLelang);
          setState((prev) => {
            const merged = backendList.map((bs) => {
              const local = prev.sesi.find((ls) => ls.id === bs.id);
              if (!local) return bs;
              // Jika di lokal sudah Selesai atau memiliki bid lebih banyak, pertahankan status lokal
              if (
                local.status === "Selesai" ||
                local.status === "Dibatalkan" ||
                local.bids.length > bs.bids.length
              ) {
                return {
                  ...bs,
                  status: local.status,
                  bids: local.bids.length >= bs.bids.length ? local.bids : bs.bids,
                  pemenang: local.pemenang || bs.pemenang,
                  bayar: local.bayar || bs.bayar,
                  sisaDetik: local.status === "Selesai" ? 0 : bs.sisaDetik,
                };
              }
              return bs;
            });
            const extra = prev.sesi.filter(
              (ls) => !backendList.some((bs) => bs.id === ls.id)
            );
            return { ...prev, sesi: [...merged, ...extra] };
          });
        }
      })
      .catch(() => {});

    api<{ data: any[]; summary: any }>("/api/seller/payouts")
      .then((r) => {
        if (r && Array.isArray(r.data) && r.data.length > 0) {
          const mapped = r.data.map((p, idx) => ({
            id: String(p.id ?? idx + 1),
            tanggal: formatTanggalHariIni(),
            pesanan: p.order?.orderCode ?? `PS-${p.orderId}`,
            pembeli: p.order?.buyer?.name ?? "Pembeli",
            metode: p.order?.paymentMethod ?? "Transfer Bank",
            kotor: p.grossAmount,
            komisi: p.platformFee,
            gateway: p.gatewayFee,
            status: (p.status === "RELEASED" ? "Diteruskan" : p.status === "REFUNDED" ? "Dikembalikan" : "Dalam Proses") as "Dalam Proses" | "Diteruskan" | "Dikembalikan",
            estimasi: "1x24 jam",
          }));
          setState((prev) => ({ ...prev, pembayaran: mapped }));
        }
      })
      .catch(() => {});

    api<{ data: any[] }>("/api/seller/claims")
      .then((r) => {
        if (r && Array.isArray(r.data)) {
          setState((prev) => ({
            ...prev,
            klaim: r.data.map(claimToKlaim),
          }));
        }
      })
      .catch(() => {});

    // 1. BroadcastChannel untuk sinkronisasi seketika antar-tab tanpa reload
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      broadcastRef.current = channel;

      channel.onmessage = (event) => {
        if (event.data?.type === "SYNC_STATE" && event.data?.state) {
          isSyncingFromExternal.current = true;
          setState(event.data.state);
        } else if (event.data?.type === "NEW_ORDER" && event.data?.order) {
          const o = event.data.order;
          const mapped: Pesanan = {
            id: o.id || `PS-${Date.now().toString().slice(-4)}`,
            pembeli: o.pembeli || "Pembeli Baru",
            alamat: o.alamat || "Alamat Pembeli",
            ikan: o.ikan || "Ikan Cupang",
            jumlah: o.jumlah || 1,
            hargaSatuan: o.hargaSatuan || 50000,
            ongkir: o.ongkir || 25000,
            sumber: o.sumber || "Beli langsung",
            metode: o.metode || "Transfer Bank",
            tanggal: formatTanggalHariIni(),
            status: o.status || "Dibayar",
          };
          setState(prev => {
            if (prev.pesanan.some(p => p.id === mapped.id)) return prev;
            return {
              ...prev,
              pesanan: [mapped, ...prev.pesanan],
              notif: [
                {
                  id: `nt-${Date.now()}`,
                  jenis: "Pesanan",
                  judul: `Pesanan Baru Masuk (${mapped.id})`,
                  isi: `${mapped.pembeli} memesan ${mapped.ikan} (${mapped.jumlah} ekor).`,
                  waktu: "Baru saja",
                  grup: "Hari ini",
                  href: "/pesanan",
                  dibaca: false,
                },
                ...prev.notif,
              ],
            };
          });
        } else if (event.data?.type === "NEW_BID" && event.data?.bid) {
          const { sesiId, nama, jumlah } = event.data.bid;
          addBid(String(sesiId), { nama, jumlah });
        }
      };
    }

    // 2. Storage event fallback
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "ecupfish_new_order_event" && e.newValue) {
        try {
          const o = JSON.parse(e.newValue);
          const mapped: Pesanan = {
            id: o.id || `PS-${Date.now().toString().slice(-4)}`,
            pembeli: o.pembeli || "Pembeli Baru",
            alamat: o.alamat || "Alamat Pembeli",
            ikan: o.ikan || "Ikan Cupang",
            jumlah: o.jumlah || 1,
            hargaSatuan: o.hargaSatuan || 50000,
            ongkir: o.ongkir || 25000,
            sumber: o.sumber || "Beli langsung",
            metode: o.metode || "Transfer Bank",
            tanggal: formatTanggalHariIni(),
            status: o.status || "Dibayar",
          };
          setState(prev => {
            if (prev.pesanan.some(p => p.id === mapped.id)) return prev;
            return { ...prev, pesanan: [mapped, ...prev.pesanan] };
          });
        } catch {}
      } else if (e.key === "ecupfish_new_bid_event" && e.newValue) {
        try {
          const b = JSON.parse(e.newValue);
          addBid(String(b.sesiId), { nama: b.nama, jumlah: b.jumlah });
        } catch {}
      }
    };
    window.addEventListener("storage", handleStorage);

    // 3. Socket.IO connection ke backend (jika backend aktif)
    try {
      const sock = getSocket();
      sock.on("connect", () => {
        setIsRealtimeActive(true);
      });

      sock.on("auction:started", (data: { auctionId: number | string }) => {
        setState(prev => ({
          ...prev,
          sesi: prev.sesi.map(s =>
            String(s.id) === String(data.auctionId) ? { ...s, status: "Live" } : s
          ),
        }));
      });

      sock.on("auction:bid", (data: any) => {
        if (!data?.auctionId) return;
        const sesiId = String(data.auctionId);
        const bidderName = data.bid?.bidder?.name || "Pembeli";
        const amount = data.currentPrice || data.bid?.amount;
        if (amount) {
          addBid(sesiId, { nama: bidderName, jumlah: amount });
        }
      });

      sock.on("auction:ended", (data: { auctionId: number | string; winnerId?: number; finalPrice?: number }) => {
        // Otomatis akhiri sesi di frontend jika backend mengirim event
        selesaikanSesi(String(data.auctionId));
      });

      sock.on("order:new", (orderData: any) => {
        if (!orderData) return;
        const mapped: Pesanan = {
          id: orderData.orderCode || `P-${Date.now().toString().slice(-4)}`,
          pembeli: orderData.recipientName || orderData.buyer?.name || "Pembeli Baru",
          alamat: orderData.shippingAddress || "Alamat Pembeli",
          ikan: orderData.items?.[0]?.productName || "Ikan Cupang",
          jumlah: orderData.items?.[0]?.quantity || 1,
          hargaSatuan: orderData.items?.[0]?.unitPrice || orderData.grandTotal || 50000,
          ongkir: orderData.shippingCost || 25000,
          sumber: orderData.source === "AUCTION" ? "Lelang" : "Beli langsung",
          metode: "Transfer Bank",
          tanggal: formatTanggalHariIni(),
          status: "Menunggu Bayar",
        };
        setState(prev => {
          if (prev.pesanan.some(p => p.id === mapped.id)) return prev;
          return { ...prev, pesanan: [mapped, ...prev.pesanan] };
        });
      });

      sock.on("claim:updated", () => {
        api<{ data: any[] }>("/api/seller/claims")
          .then((r) => {
            if (r && Array.isArray(r.data)) {
              setState((prev) => ({
                ...prev,
                klaim: r.data.map(claimToKlaim),
              }));
            }
          })
          .catch(() => {});
      });
    } catch {}

    return () => {
      window.removeEventListener("storage", handleStorage);
      if (broadcastRef.current) {
        broadcastRef.current.close();
      }
    };
  }, []);

  // Broadcast perubahan state antar-tab (tanpa menyimpan snapshot ke localStorage)
  useEffect(() => {
    if (!isSyncingFromExternal.current && broadcastRef.current) {
      broadcastRef.current.postMessage({ type: "SYNC_STATE", state });
    }
    isSyncingFromExternal.current = false;
  }, [state]);

  const addIkan = (item: Ikan) => {
    setState(prev => ({
      ...prev,
      ikan: [item, ...prev.ikan],
    }));
  };

  const updateIkan = (id: string, patch: Partial<Ikan>) => {
    setState(prev => ({
      ...prev,
      ikan: prev.ikan.map(item => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const deleteIkan = (id: string) => {
    setState(prev => ({
      ...prev,
      ikan: prev.ikan.filter(item => item.id !== id),
    }));
  };

  const addSesi = (item: SesiLelang) => {
    setState(prev => ({
      ...prev,
      sesi: [item, ...prev.sesi],
    }));
  };

  const updateSesi = (id: string, patch: Partial<SesiLelang>) => {
    setState(prev => ({
      ...prev,
      sesi: prev.sesi.map(s => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteSesi = (id: string) => {
    setState(prev => ({
      ...prev,
      sesi: prev.sesi.filter(s => s.id !== id),
    }));
  };

  // 1. Eksekusi Live Bidding Real-Time
  const addBid = (
    sesiId: string,
    newBid: { nama: string; jumlah: number; waktu?: string }
  ) => {
    setState(prev => {
      const sesiTarget = prev.sesi.find(s => s.id === sesiId);
      if (!sesiTarget) return prev;

      const bidItem: Bid = {
        nama: newBid.nama.trim() || "Penawar Anonim",
        jumlah: newBid.jumlah,
        waktu: newBid.waktu || "Baru saja",
      };

      const bidsBaru = [
        bidItem,
        ...sesiTarget.bids.filter(
          b => !(b.nama === bidItem.nama && b.jumlah === bidItem.jumlah)
        ),
      ].sort((a, b) => b.jumlah - a.jumlah);

      // Perpanjangan anti-sniping 30 detik jika waktu tersisa menipis
      const sisaBaru =
        sesiTarget.sisaDetik < 30 ? sesiTarget.sisaDetik + 30 : sesiTarget.sisaDetik;

      const notifBaru: Notif = {
        id: `nt-${Date.now()}`,
        jenis: "Lelang",
        judul: `Tawaran Baru di Sesi #${sesiTarget.id}`,
        isi: `${bidItem.nama} memasang tawaran sebesar Rp ${bidItem.jumlah.toLocaleString("id-ID")}`,
        waktu: "Baru saja",
        grup: "Hari ini",
        href: `/lelang/sesi/${sesiTarget.id}`,
        dibaca: false,
      };

      return {
        ...prev,
        sesi: prev.sesi.map(s =>
          s.id === sesiId
            ? {
                ...s,
                bids: bidsBaru,
                sisaDetik: sisaBaru,
              }
            : s
        ),
        notif: [notifBaru, ...prev.notif],
      };
    });
  };

  // 2. Eksekusi Pengakhiran Sesi Lelang -> Otomatis Buat Pesanan & Kurangi Stok
  const selesaikanSesi = (
    sesiId: string,
    customWinner?: { nama: string; jumlah: number }
  ) => {
    setState(prev => {
      const sesiTarget = prev.sesi.find(s => s.id === sesiId);
      if (!sesiTarget) return prev;

      const winnerBid = customWinner || sesiTarget.bids[0];
      const newOrderId = `LL-${Date.now().toString().slice(-4)}`;
      const tanggalSkrg = formatTanggalHariIni();

      let pesananBaru = [...prev.pesanan];
      let ikanBaru = [...prev.ikan];
      let notifBaru = [...prev.notif];

      if (winnerBid) {
        // Cek apakah pesanan untuk lelang ini sudah pernah dibuat sebelumnya agar tidak masuk double
        const sudahAda = prev.pesanan.some(
          p =>
            p.sumber === "Lelang" &&
            (p.id === newOrderId ||
              ((p.ikan.toLowerCase().includes(sesiTarget.produk.toLowerCase()) ||
                sesiTarget.produk.toLowerCase().includes(p.ikan.toLowerCase())) &&
                p.pembeli.toLowerCase() === winnerBid.nama.toLowerCase()))
        );

        if (!sudahAda) {
          const createdOrder: Pesanan = {
            id: newOrderId,
            pembeli: winnerBid.nama,
            alamat: "Jl. Rungkut Asri Timur No. 18, Surabaya",
            ikan: `${sesiTarget.produk}`,
            jumlah: 1,
            hargaSatuan: winnerBid.jumlah,
            ongkir: 0,
            total: winnerBid.jumlah,
            sumber: "Lelang",
            metode: "Transfer Bank (BCA)",
            tanggal: tanggalSkrg,
            status: "Menunggu Bayar",
          };
          pesananBaru = deduplicatePesanan([createdOrder, ...pesananBaru]);

          // Kurangi stok ikan terkait
          ikanBaru = ikanBaru.map(ik => {
            const match =
              ik.nama.toLowerCase().includes(sesiTarget.produk.toLowerCase()) ||
              sesiTarget.produk.toLowerCase().includes(ik.nama.toLowerCase());
            if (match && ik.stok > 0) {
              const sisaStok = ik.stok - 1;
              return {
                ...ik,
                stok: sisaStok,
                status: sisaStok === 0 ? "Habis" : ik.status,
              };
            }
            return ik;
          });

          notifBaru.unshift({
            id: `nt-${Date.now()}`,
            jenis: "Lelang",
            judul: `Sesi Lelang #${sesiTarget.id} Selesai!`,
            isi: `Dimenangkan oleh ${winnerBid.nama} sebesar Rp ${winnerBid.jumlah.toLocaleString("id-ID")}. Pesanan #${newOrderId} otomatis dibuat.`,
            waktu: "Baru saja",
            grup: "Hari ini",
            href: `/pesanan`,
            dibaca: false,
          });
        }
      }

      return {
        ...prev,
        sesi: prev.sesi.map(s =>
          s.id === sesiId
            ? {
                ...s,
                status: "Selesai",
                pemenang: winnerBid?.nama,
                bayar: winnerBid ? "Menunggu Bayar" : undefined,
              }
            : s
        ),
        pesanan: pesananBaru,
        ikan: ikanBaru,
        notif: notifBaru,
      };
    });
  };

  const updateStatusPesanan = (id: string, status: StatusPesanan, resi?: string) => {
    setState(prev => {
      const target = prev.pesanan.find(p => p.id === id);
      const pesananBaru = prev.pesanan.map(p => (p.id === id ? { ...p, status } : p));

      let pengirimanBaru = [...prev.pengiriman];
      if (target && ["Dibayar", "Dikemas", "Dikirim", "Selesai"].includes(status)) {
        const statusKirim: StatusKirim =
          status === "Dikirim"
            ? "Dalam Pengiriman"
            : status === "Selesai"
            ? "Diterima"
            : "Diproses";
        const ada = pengirimanBaru.some(k => k.id === id);
        if (ada) {
          pengirimanBaru = pengirimanBaru.map(k =>
            k.id === id
              ? {
                  ...k,
                  status: statusKirim,
                  resi: resi && resi.trim() ? resi.trim() : k.resi,
                }
              : k
          );
        } else {
          pengirimanBaru.unshift({
            id: target.id,
            pembeli: target.pembeli,
            ikan: `${target.ikan} · ${target.jumlah} ekor`,
            kurir: "JNE YES",
            resi: resi && resi.trim() ? resi.trim() : "—",
            grade: "A",
            tanggalKirim: target.tanggal,
            alamat: target.alamat,
            telp: "0812-3456-7890",
            berat: Math.max(1, Number((target.jumlah * 0.25).toFixed(1))),
            status: statusKirim,
          });
        }
      } else if (status === "Dibatalkan") {
        pengirimanBaru = pengirimanBaru.filter(k => k.id !== id);
      }

      const pembayaranBaru = prev.pembayaran.map(b => {
        if (b.pesanan !== id) return b;
        if (status === "Selesai") {
          return {
            ...b,
            status: "Diteruskan" as const,
            estimasi: "Sudah diteruskan ke rekening",
          };
        }
        if (status === "Dibatalkan") {
          return {
            ...b,
            status: "Dikembalikan" as const,
            estimasi: "Dikembalikan ke pembeli",
          };
        }
        return b;
      });

      // Jika belum ada di pembayaran dan status berubah jadi Dibayar, tambahkan ke pembayaran escrow
      if (
        target &&
        status === "Dibayar" &&
        !pembayaranBaru.some(b => b.pesanan === id)
      ) {
        const kotor = target.hargaSatuan * target.jumlah;
        const komisi = 0;
        const gateway = 0;
        pembayaranBaru.unshift({
          id: `b-${Date.now()}`,
          tanggal: target.tanggal,
          pesanan: target.id,
          pembeli: target.pembeli,
          metode: target.metode,
          kotor,
          komisi,
          gateway,
          status: "Dalam Proses",
          estimasi: "Setelah pesanan tiba + 1×24 jam",
        });
      }

      return {
        ...prev,
        pesanan: pesananBaru,
        pengiriman: pengirimanBaru,
        pembayaran: pembayaranBaru,
      };
    });
  };

  // 3. Konfirmasi Bayar Pesanan
  const konfirmasiBayarPesanan = (pesananId: string) => {
    updateStatusPesanan(pesananId, "Dibayar");
  };

  // 4. Kirim Pesanan dengan No. Resi & Kurir
  const kirimPesanan = (pesananId: string, resi: string, kurir?: string) => {
    setState(prev => {
      const target = prev.pesanan.find(p => p.id === pesananId);
      if (!target) return prev;

      const resiFinal =
        resi && resi.trim()
          ? resi.trim()
          : `122938${Math.floor(10 + Math.random() * 89)}`;
      const kurirFinal = kurir || "JNE YES";

      const pesananBaru = prev.pesanan.map(p =>
        p.id === pesananId ? { ...p, status: "Dikirim" as StatusPesanan } : p
      );

      let pengirimanBaru = prev.pengiriman.map(k =>
        k.id === pesananId
          ? {
              ...k,
              status: "Dalam Pengiriman" as StatusKirim,
              resi: resiFinal,
              kurir: kurirFinal,
            }
          : k
      );

      if (!pengirimanBaru.some(k => k.id === pesananId)) {
        pengirimanBaru.unshift({
          id: target.id,
          pembeli: target.pembeli,
          ikan: `${target.ikan} · ${target.jumlah} ekor`,
          kurir: kurirFinal,
          resi: resiFinal,
          grade: "A",
          tanggalKirim: formatTanggalHariIni(),
          alamat: target.alamat,
          telp: "0812-3456-7890",
          berat: Math.max(1, Number((target.jumlah * 0.25).toFixed(1))),
          status: "Dalam Pengiriman",
        });
      }

      const notifBaru: Notif = {
        id: `nt-${Date.now()}`,
        jenis: "Pesanan",
        judul: `Pesanan #${pesananId} Dikirim`,
        isi: `Paket telah diserahkan ke ${kurirFinal} dengan No. Resi ${resiFinal}`,
        waktu: "Baru saja",
        grup: "Hari ini",
        href: `/pengiriman`,
        dibaca: false,
      };

      return {
        ...prev,
        pesanan: pesananBaru,
        pengiriman: pengirimanBaru,
        notif: [notifBaru, ...prev.notif],
      };
    });
  };

  // 5. Selesaikan Pesanan -> Dana Masuk Saldo & Otomatis Buat Ulasan Pembeli
  const selesaikanPesanan = (pesananId: string) => {
    setState(prev => {
      const target = prev.pesanan.find(p => p.id === pesananId);
      if (!target) return prev;

      const tanggalSkrg = formatTanggalHariIni();
      const pesananBaru = prev.pesanan.map(p =>
        p.id === pesananId ? { ...p, status: "Selesai" as StatusPesanan } : p
      );

      const pengirimanBaru = prev.pengiriman.map(k =>
        k.id === pesananId ? { ...k, status: "Diterima" as StatusKirim } : k
      );

      const pembayaranBaru = prev.pembayaran.map(b =>
        b.pesanan === pesananId
          ? {
              ...b,
              status: "Diteruskan" as const,
              estimasi: `Sudah diteruskan (${tanggalSkrg})`,
            }
          : b
      );

      // Otomatis buat ulasan pembeli bintang 5
      const ulasanBaru: Ulasan = {
        id: `ul-${Date.now()}`,
        nama: target.pembeli,
        produk: target.ikan,
        bintang: 5,
        komentar:
          "Ikan cupang sampai dalam kondisi sangat sehat, lincah, warna cerah sesuai foto. Pengemasan double plastik + oksigen sangat rapi!",
        tags: ["Ikan Sehat & Aktif", "Pengiriman Cepat", "Sesuai Foto"],
        foto: 1,
        tanggal: tanggalSkrg,
      };

      const notifBaru: Notif = {
        id: `nt-${Date.now()}`,
        jenis: "Pesanan",
        judul: `Pesanan #${pesananId} Selesai & Diterima`,
        isi: `Pembeli mengonfirmasi pesanan tiba. Dana telah diteruskan ke saldo rekening.`,
        waktu: "Baru saja",
        grup: "Hari ini",
        href: `/pembayaran`,
        dibaca: false,
      };

      return {
        ...prev,
        pesanan: pesananBaru,
        pengiriman: pengirimanBaru,
        pembayaran: pembayaranBaru,
        ulasan: [ulasanBaru, ...prev.ulasan],
        notif: [notifBaru, ...prev.notif],
      };
    });
  };

  const updatePengiriman = (id: string, patch: Partial<Pengiriman>) => {
    setState(prev => {
      const pengirimanBaru = prev.pengiriman.map(k =>
        k.id === id ? { ...k, ...patch } : k
      );
      let pesananBaru = prev.pesanan;
      let pembayaranBaru = prev.pembayaran;

      if (patch.status === "Dalam Pengiriman") {
        pesananBaru = pesananBaru.map(p =>
          p.id === id ? { ...p, status: "Dikirim" } : p
        );
      } else if (patch.status === "Diterima") {
        pesananBaru = pesananBaru.map(p =>
          p.id === id ? { ...p, status: "Selesai" } : p
        );
        pembayaranBaru = pembayaranBaru.map(b =>
          b.pesanan === id
            ? {
                ...b,
                status: "Diteruskan",
                estimasi: "Sudah diteruskan ke rekening",
              }
            : b
        );
      } else if (patch.status === "Diproses") {
        pesananBaru = pesananBaru.map(p =>
          p.id === id && p.status !== "Dibayar" ? { ...p, status: "Dikemas" } : p
        );
      }

      return {
        ...prev,
        pengiriman: pengirimanBaru,
        pesanan: pesananBaru,
        pembayaran: pembayaranBaru,
      };
    });
  };

  const deletePengiriman = (id: string) => {
    setState(prev => ({
      ...prev,
      pengiriman: prev.pengiriman.filter(k => k.id !== id),
      pesanan: prev.pesanan.filter(p => p.id !== id),
    }));
  };

  const updateKlaim = (
    id: string,
    status: StatusKlaim,
    payload?: { resolutionType?: string; approvedAmount?: number; sellerNote?: string }
  ) => {
    const cleanId = id.replace(/\D/g, "") || id;
    if (/^\d+$/.test(cleanId)) {
      const backendStatus = status === "Disetujui" ? "APPROVED" : "REJECTED";
      api(`/api/seller/claims/${cleanId}`, {
        method: "PATCH",
        body: jsonBody({
          status: backendStatus,
          resolutionType: payload?.resolutionType ?? (status === "Disetujui" ? "REFUND_FULL" : undefined),
          approvedAmount: payload?.approvedAmount,
          sellerNote: payload?.sellerNote,
        }),
      }).catch(() => {});
    }

    setState(prev => {
      const target = prev.klaim.find(k => k.id === id);
      const klaimBaru = prev.klaim.map(k => (k.id === id ? { ...k, status, ...payload } : k));
      let pembayaranBaru = prev.pembayaran;

      if (target && status === "Disetujui") {
        pembayaranBaru = pembayaranBaru.map(b =>
          b.pesanan === target.pesanan
            ? {
                ...b,
                status: "Dikembalikan",
                estimasi: `Dikembalikan (Klaim #${target.id})`,
              }
            : b
        );
      }

      return { ...prev, klaim: klaimBaru, pembayaran: pembayaranBaru };
    });
  };

  // 6. Tarik Saldo / Pencairan Dana
  const tarikSaldo = (nominal: number, rekeningTujuan: string) => {
    const tanggalSkrg = formatTanggalHariIni();
    setState(prev => {
      const idBaru = `wd-${Date.now()}`;
      const newPayout: Pembayaran = {
        id: idBaru,
        tanggal: tanggalSkrg,
        pesanan: `Pencairan Saldo (${rekeningTujuan})`,
        pembeli: "Toko eCupFish (Penjual)",
        metode: rekeningTujuan,
        kotor: nominal,
        komisi: 0,
        gateway: 2500,
        status: "Diteruskan",
        estimasi: "Pencairan berhasil ditransfer",
      };

      const notifBaru: Notif = {
        id: `nt-${Date.now()}`,
        jenis: "Pesanan",
        judul: `Pencairan Dana Berhasil`,
        isi: `Penarikan saldo sebesar Rp ${nominal.toLocaleString("id-ID")} telah dikirim ke rekening ${rekeningTujuan}.`,
        waktu: "Baru saja",
        grup: "Hari ini",
        href: `/pembayaran`,
        dibaca: false,
      };

      return {
        ...prev,
        pembayaran: [newPayout, ...prev.pembayaran],
        notif: [notifBaru, ...prev.notif],
      };
    });
    return true;
  };

  const resetSemuaData = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("ecupfish_dashboard_")) localStorage.removeItem(k);
      });
      localStorage.removeItem("ecupfish_new_order_event");
      localStorage.removeItem("ecupfish_new_bid_event");
      localStorage.removeItem("ecupfish_chat_sync");
    } catch {}
    // Reset chat backend relay juga
    try {
      api("/api/chat/messages", { method: "DELETE" }).catch(() => {});
    } catch {}
    const fresh = buildInitialState();
    setState(fresh);
  };

  const setSemuaDataNol = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith("ecupfish_dashboard_")) localStorage.removeItem(k);
      });
    } catch {}
    try {
      api("/api/chat/messages", { method: "DELETE" }).catch(() => {});
    } catch {}
    const emptyState: DashboardState = buildInitialState();
    setState(emptyState);
  };

  return (
    <DashboardDataContext.Provider
      value={{
        ...state,
        isRealtimeActive,
        setIkan: updater =>
          setState(prev => ({
            ...prev,
            ikan: typeof updater === "function" ? updater(prev.ikan) : updater,
          })),
        addIkan,
        updateIkan,
        deleteIkan,
        addSesi,
        updateSesi,
        deleteSesi,
        addBid,
        selesaikanSesi,
        updateStatusPesanan,
        konfirmasiBayarPesanan,
        kirimPesanan,
        selesaikanPesanan,
        updatePengiriman,
        deletePengiriman,
        updateKlaim,
        tarikSaldo,
        setUlasan: updater =>
          setState(prev => ({
            ...prev,
            ulasan: typeof updater === "function" ? updater(prev.ulasan) : updater,
          })),
        setNotif: updater =>
          setState(prev => ({
            ...prev,
            notif: typeof updater === "function" ? updater(prev.notif) : updater,
          })),
        setRekening: updater =>
          setState(prev => ({
            ...prev,
            rekening:
              typeof updater === "function" ? updater(prev.rekening) : updater,
          })),
        resetSemuaData,
        setSemuaDataNol,
      }}
    >
      {children}
    </DashboardDataContext.Provider>
  );
}

export function useDashboardData() {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error(
      "useDashboardData harus dipakai di dalam DashboardDataProvider"
    );
  }
  return ctx;
}