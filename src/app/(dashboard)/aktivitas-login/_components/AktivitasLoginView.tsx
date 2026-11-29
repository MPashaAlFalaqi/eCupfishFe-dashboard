"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import SearchInput from "@/components/SearchInput";
import { Badge, Button, Card, Pill } from "@/components/ui";
import {
  getLoginActivities,
  getLoginActivitiesSummary,
  type LoginActivitiesSummary,
  type LoginActivityItem,
  type LoginEvent,
} from "@/lib/api";

function formatWaktu(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function EventPill({ event }: { event: LoginEvent }) {
  if (event === "LOGIN_SUCCESS") return <Pill tone="green">Berhasil</Pill>;
  if (event === "LOGIN_FAILED") return <Pill tone="red">Gagal</Pill>;
  return <Pill tone="gray">Logout</Pill>;
}

function RoleBadge({ role }: { role: LoginActivityItem["role"] }) {
  if (!role) return <span className="text-xs text-primary-300">—</span>;
  if (role === "BUYER") return <Badge tone="blue">BUYER</Badge>;
  if (role === "ADMIN") return <Badge tone="gold">ADMIN</Badge>;
  return <Badge tone="gray">{role}</Badge>;
}

export default function AktivitasLoginView() {
  const [rows, setRows] = useState<LoginActivityItem[]>([]);
  const [summary, setSummary] = useState<LoginActivitiesSummary>({
    total: 0,
    successCount: 0,
    failedCount: 0,
    logoutCount: 0,
    buyerSuccessCount: 0,
    todayCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter & pagination
  const [q, setQ] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("BUYER");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [listRes, summaryRes] = await Promise.all([
        getLoginActivities({
          event: eventFilter || undefined,
          role: roleFilter || undefined,
          q: q.trim() || undefined,
          from: from || undefined,
          to: to || undefined,
          page,
          limit,
        }),
        getLoginActivitiesSummary({
          from: from || undefined,
          to: to || undefined,
          role: roleFilter || undefined,
        }),
      ]);
      setRows(listRes.data);
      setMeta(listRes.meta);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data aktivitas login."
      );
    } finally {
      setLoading(false);
    }
  }, [eventFilter, roleFilter, q, from, to, page, limit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReset = () => {
    setQ("");
    setEventFilter("");
    setRoleFilter("BUYER");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const startIdx = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const endIdx = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="space-y-4">
      <Topbar
        title="Aktivitas Login Pembeli"
        subtitle="Pantau riwayat percobaan masuk, gagal login, dan logout pengguna"
        action={
          <Button
            type="button"
            variant="outline"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Muat Ulang
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Aktivitas"
          value={String(summary.total)}
          icon={Activity}
          variant="navy"
          note={roleFilter ? `Filter role: ${roleFilter}` : "Semua role"}
        />
        <StatCard
          label="Login Berhasil"
          value={String(summary.successCount)}
          icon={CheckCircle2}
          iconTone="blue"
          note={`${summary.buyerSuccessCount} login pembeli`}
          noteTone="blue"
        />
        <StatCard
          label="Login Gagal"
          value={String(summary.failedCount)}
          icon={AlertTriangle}
          variant="gold"
          note="Percobaan gagal masuk"
        />
        <StatCard
          label="Aktivitas Hari Ini"
          value={String(summary.todayCount)}
          icon={Clock}
          iconTone="gold"
          note={`${summary.logoutCount} aktivitas logout`}
        />
      </div>

      <Card className="!p-3">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={q}
            onChange={(val) => {
              setQ(val);
              setPage(1);
            }}
            placeholder="Cari email atau nama akun..."
          />

          <select
            aria-label="Filter Event"
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            className="input !w-auto font-medium"
          >
            <option value="">Semua Event</option>
            <option value="LOGIN_SUCCESS">Login Berhasil</option>
            <option value="LOGIN_FAILED">Login Gagal</option>
            <option value="LOGOUT">Logout</option>
          </select>

          <select
            aria-label="Filter Role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="input !w-auto font-medium"
          >
            <option value="BUYER">Pembeli (BUYER)</option>
            <option value="ADMIN">Admin (ADMIN)</option>
            <option value="">Semua Role</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Dari tanggal"
              className="input !w-auto"
              value={from}
              max={to || undefined}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
            <span className="text-primary-400">–</span>
            <input
              type="date"
              aria-label="Sampai tanggal"
              className="input !w-auto"
              value={to}
              min={from || undefined}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-primary-400">{meta.total} hasil</span>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="!px-3 !py-1.5"
            >
              <RotateCcw size={14} />
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-primary-50 text-xs uppercase tracking-wide text-primary-400">
                <th className="px-3 py-2.5 font-medium">Waktu</th>
                <th className="px-3 py-2.5 font-medium">Email / Akun</th>
                <th className="px-3 py-2.5 font-medium">Role</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">IP & Perangkat</th>
                <th className="px-3 py-2.5 font-medium">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-50">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-primary-400">
                    Memuat data aktivitas login...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-primary-400">
                    Belum ada catatan aktivitas login yang sesuai filter.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-primary-50/40">
                    <td className="px-3 py-3 whitespace-nowrap text-xs text-primary-700">
                      {formatWaktu(row.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-primary-900">
                        {row.emailAttempted}
                      </p>
                      {row.user?.name && (
                        <p className="text-xs text-primary-400">{row.user.name}</p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <RoleBadge role={row.role} />
                    </td>
                    <td className="px-3 py-3">
                      <EventPill event={row.event} />
                    </td>
                    <td className="px-3 py-3 max-w-[220px]">
                      <p className="text-xs font-medium text-primary-800">
                        {row.ip || "—"}
                      </p>
                      {row.userAgent && (
                        <p
                          title={row.userAgent}
                          className="truncate text-[11px] text-primary-400"
                        >
                          {row.userAgent}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-primary-600">
                      {row.reason || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta.total > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-primary-50 px-3 py-3 text-xs text-primary-500">
            <div className="flex items-center gap-2">
              <span>
                Menampilkan <b className="text-primary-800">{startIdx}</b>–
                <b className="text-primary-800">{endIdx}</b> dari{" "}
                <b className="text-primary-800">{meta.total}</b> data
              </span>

              <div className="ml-2 flex items-center gap-1.5">
                <span className="text-[11px] text-primary-400">Baris:</span>
                <select
                  aria-label="Pilih jumlah baris per halaman"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded border border-primary-200 bg-white px-2 py-1 text-xs font-semibold text-primary-700 outline-none hover:border-primary-400 focus:border-primary-500"
                >
                  {[10, 20, 50].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(1)}
                disabled={meta.page <= 1}
                aria-label="Ke halaman pertama"
                className="grid h-7 w-7 place-items-center rounded-lg border border-primary-100 bg-white text-primary-500 transition-colors hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={meta.page <= 1}
                aria-label="Halaman sebelumnya"
                className="grid h-7 w-7 place-items-center rounded-lg border border-primary-100 bg-white text-primary-500 transition-colors hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 font-semibold text-primary-800">
                Hal {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={meta.page >= meta.totalPages}
                aria-label="Halaman selanjutnya"
                className="grid h-7 w-7 place-items-center rounded-lg border border-primary-100 bg-white text-primary-500 transition-colors hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPage(meta.totalPages)}
                disabled={meta.page >= meta.totalPages}
                aria-label="Ke halaman terakhir"
                className="grid h-7 w-7 place-items-center rounded-lg border border-primary-100 bg-white text-primary-500 transition-colors hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
