"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCheck,
  Gavel,
  MessageCircle,
  Package,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import clsx from "clsx";
import Topbar from "@/components/Topbar";
import FilterBar from "@/components/FilterBar";
import { useToast } from "@/components/Toast";
import { Button, Card } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

interface ApiNotif {
  id: number;
  category: string;
  title: string;
  body: string;
  href?: string | null;
  isRead: boolean;
  createdAt: string;
}

type JenisNotif = "Pesanan" | "Lelang" | "Klaim" | "Stok" | "Pesan";
type GrupWaktu = "Hari ini" | "Kemarin" | "Sebelumnya";

interface MappedNotif {
  id: number;
  jenis: JenisNotif;
  judul: string;
  isi: string;
  href: string;
  dibaca: boolean;
  waktu: string;
  grup: GrupWaktu;
}

const jenisList: JenisNotif[] = ["Pesanan", "Lelang", "Klaim", "Stok", "Pesan"];
const icon: Record<JenisNotif, LucideIcon> = {
  Pesanan: ShoppingBag,
  Lelang: Gavel,
  Klaim: ShieldAlert,
  Stok: Package,
  Pesan: MessageCircle,
};

function mapCategory(cat: string): JenisNotif {
  switch (cat?.toUpperCase()) {
    case "AUCTION":
      return "Lelang";
    case "CLAIM":
      return "Klaim";
    case "STOCK":
      return "Stok";
    case "CHAT":
      return "Pesan";
    default:
      return "Pesanan";
  }
}

function formatGrupDanWaktu(iso: string): { grup: GrupWaktu; waktu: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return { grup: "Hari ini", waktu: "Baru saja" };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const dayDiff = Math.round((+today - +targetDay) / 86400000);

  const grup: GrupWaktu =
    dayDiff <= 0 ? "Hari ini" : dayDiff === 1 ? "Kemarin" : "Sebelumnya";

  const diffMin = Math.floor((+now - +dt) / 60000);
  const waktu =
    diffMin < 1
      ? "Baru saja"
      : diffMin < 60
      ? `${diffMin} menit lalu`
      : diffMin < 1440
      ? `${Math.floor(diffMin / 60)} jam lalu`
      : dt.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

  return { grup, waktu };
}

function normalizeHref(href: string | null | undefined, jenis: JenisNotif): string {
  if (href && href.startsWith("/")) return href;
  switch (jenis) {
    case "Lelang":
      return "/lelang/sesi";
    case "Klaim":
      return "/klaim";
    case "Stok":
      return "/stok";
    case "Pesan":
      return "/chat";
    default:
      return "/pesanan";
  }
}

export default function NotifView() {
  const [items, setItems] = useState<MappedNotif[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const toast = useToast();
  const [q, setQ] = useState("");
  const [jenis, setJenis] = useState("");
  const [status, setStatus] = useState("");
  const [waktu, setWaktu] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<{ data: ApiNotif[] }>("/api/notifications");
      const mapped = (res.data ?? []).map((n) => {
        const j = mapCategory(n.category);
        const { grup, waktu: w } = formatGrupDanWaktu(n.createdAt);
        return {
          id: n.id,
          jenis: j,
          judul: n.title,
          isi: n.body,
          href: normalizeHref(n.href, j),
          dibaca: Boolean(n.isRead),
          waktu: w,
          grup,
        };
      });
      setItems(mapped);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal memuat notifikasi."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unread = items.filter((i) => !i.dibaca).length;
  const k = q.toLowerCase();
  const rows = items.filter(
    (i) =>
      (!jenis || i.jenis === jenis) &&
      (!waktu || i.grup === waktu) &&
      (!status || (status === "Belum dibaca" ? !i.dibaca : i.dibaca)) &&
      [i.judul, i.isi].some((v) => v.toLowerCase().includes(k))
  );

  const read = async (id: number) => {
    setItems((s) => s.map((i) => (i.id === id ? { ...i, dibaca: true } : i)));
    try {
      await api(`/api/notifications/${id}/read`, { method: "PATCH" });
      window.dispatchEvent(new CustomEvent("ecf-notifications-updated"));
    } catch {
      // Abaikan jika gagal sinkronisasi baca tunggal
    }
  };

  const markAllRead = async () => {
    try {
      await api("/api/notifications/read-all", { method: "PATCH" });
      setItems((s) => s.map((i) => ({ ...i, dibaca: true })));
      window.dispatchEvent(new CustomEvent("ecf-notifications-updated"));
      toast("Semua notifikasi ditandai dibaca");
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : "Gagal menandai notifikasi dibaca"
      );
    }
  };

  return (
    <>
      <Topbar
        title="Notifikasi"
        subtitle={unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={loadNotifications}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Segarkan
            </Button>
            <Button
              variant="outline"
              disabled={!unread}
              onClick={markAllRead}
            >
              <CheckCheck size={16} />
              Tandai semua dibaca
            </Button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <FilterBar
        total={rows.length}
        search={{
          value: q,
          onChange: setQ,
          placeholder: "Cari notifikasi...",
        }}
        filters={[
          { label: "Jenis", value: jenis, onChange: setJenis, options: jenisList },
          {
            label: "Status",
            value: status,
            onChange: setStatus,
            options: ["Belum dibaca", "Sudah dibaca"],
          },
          {
            label: "Waktu",
            value: waktu,
            onChange: setWaktu,
            options: ["Hari ini", "Kemarin", "Sebelumnya"],
          },
        ]}
      />

      {loading && items.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-primary-400">
            Memuat notifikasi...
          </p>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-primary-400">
            Belum ada notifikasi di sini.
          </p>
        </Card>
      ) : (
        (["Hari ini", "Kemarin", "Sebelumnya"] as const).map((g) => {
          const list = rows.filter((r) => r.grup === g);
          return list.length === 0 ? null : (
            <div key={g} className="mb-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary-400">
                {g}
              </p>
              <Card className="!p-0">
                <ul className="divide-y divide-primary-50">
                  {list.map((n) => {
                    const I = icon[n.jenis];
                    return (
                      <li key={n.id}>
                        <Link
                          href={n.href}
                          onClick={() => {
                            if (!n.dibaca) read(n.id);
                          }}
                          className={clsx(
                            "flex items-start gap-3 p-4 transition hover:bg-primary-50/60",
                            !n.dibaca && "bg-primary-50/50"
                          )}
                        >
                          <span
                            className={clsx(
                              "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                              n.jenis === "Lelang"
                                ? "bg-secondary-100 text-secondary-600"
                                : "bg-primary-50 text-primary-500"
                            )}
                          >
                            <I size={18} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{n.judul}</p>
                            <p className="text-sm text-primary-500">{n.isi}</p>
                            <p className="mt-1 text-xs text-primary-400">
                              {n.waktu}
                            </p>
                          </div>
                          {!n.dibaca && (
                            <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-secondary-500" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </div>
          );
        })
      )}
    </>
  );
}
