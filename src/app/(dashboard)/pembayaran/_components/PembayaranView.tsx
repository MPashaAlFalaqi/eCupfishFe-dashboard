"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Hourglass,
  Landmark,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Wallet,
  Zap,
} from "lucide-react";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import { useToast } from "@/components/Toast";
import DataTable, { type Column } from "@/components/DataTable";
import { Button, Card, Pill } from "@/components/ui";
import {
  api,
  ApiError,
  getSellerPayments,
  getSellerPaymentsSummary,
  jsonBody,
  type SellerPaymentItem,
  type SellerPaymentsSummary,
} from "@/lib/api";
import { rp } from "@/lib/format";
import { getSocket } from "@/lib/socket";

type TablePaymentItem = Omit<SellerPaymentItem, "id"> & { id: string };

interface BankItem {
  id: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isPrimary: boolean;
}

export default function PembayaranView({
  data,
  rekening,
}: {
  data?: any;
  rekening?: any;
} = {}) {
  const toast = useToast();

  // Tab: 'payments' (Midtrans Masuk) | 'payouts' (Rekening & Pencairan)
  const [activeTab, setActiveTab] = useState<"payments" | "payouts">("payments");

  // State Pembayaran Midtrans Masuk
  const [payments, setPayments] = useState<SellerPaymentItem[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [summary, setSummary] = useState<SellerPaymentsSummary>({
    totalPaid: 0,
    countPaid: 0,
    countPending: 0,
    countFailedExpired: 0,
  });

  // Filter
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  // State Rekening & Escrow Payouts
  const [banks, setBanks] = useState<BankItem[]>([]);
  const [openBank, setOpenBank] = useState(false);
  const [editingBank, setEditingBank] = useState<BankItem | null>(null);
  const [deletingBank, setDeletingBank] = useState<BankItem | null>(null);
  const [savingBank, setSavingBank] = useState(false);
  const [bankName, setBankName] = useState("BCA");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [escrowSummary, setEscrowSummary] = useState({
    released: 0,
    disbursed: 0,
    inEscrow: 0,
    platformFee: 0,
    gatewayFee: 0,
  });

  // Load Data Pembayaran Midtrans
  const loadPayments = async () => {
    setLoadingPayments(true);
    try {
      const [resPayments, resSummary] = await Promise.all([
        getSellerPayments({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          from: dateFrom || undefined,
          to: dateTo || undefined,
          limit: 50,
        }),
        getSellerPaymentsSummary(),
      ]);

      if (resPayments?.data) {
        setPayments(resPayments.data);
      }
      if (resSummary?.data) {
        setSummary(resSummary.data);
      }
    } catch {
      // Jika database belum terisi transaksi, pakai data kosong atau fallback
    } finally {
      setLoadingPayments(false);
    }
  };

  // Load Data Payouts & Rekening
  const loadPayoutsAndBanks = async () => {
    try {
      const res = await api<{
        summary: typeof escrowSummary;
        bankAccounts: BankItem[];
      }>("/api/seller/payouts");

      if (res) {
        if (res.summary) setEscrowSummary(res.summary);
        if (res.bankAccounts) setBanks(res.bankAccounts);
      }
    } catch {
      setBanks([]);
    }
  };

  useEffect(() => {
    loadPayments();
    loadPayoutsAndBanks();
  }, [statusFilter, dateFrom, dateTo]);

  // Realtime Socket Sync
  useEffect(() => {
    const s = getSocket();
    const handlePaid = (d: any) => {
      toast(`Pembayaran baru masuk via Midtrans: ${d.orderCode || ""}`);
      loadPayments();
      loadPayoutsAndBanks();
    };
    const handleUpdate = () => {
      loadPayments();
    };

    s.on("order:paid", handlePaid);
    s.on("payment:new", handleUpdate);
    s.on("order:new", handleUpdate);

    return () => {
      s.off("order:paid", handlePaid);
      s.off("payment:new", handleUpdate);
      s.off("order:new", handleUpdate);
    };
  }, []);

  const resetFilter = () => {
    setStatusFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const openAddBankModal = () => {
    setEditingBank(null);
    setBankName("BCA");
    setAccountNumber("");
    setAccountHolder("");
    setOpenBank(true);
  };

  const openEditBankModal = (b: BankItem) => {
    setEditingBank(b);
    setBankName(b.bankName);
    setAccountNumber(b.accountNumber);
    setAccountHolder(b.accountHolder);
    setOpenBank(true);
  };

  const simpanRekening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNumber.trim() || !accountHolder.trim()) {
      toast("Lengkapi nomor rekening dan nama pemilik.");
      return;
    }
    setSavingBank(true);
    try {
      if (editingBank) {
        await api(`/api/seller/bank-accounts/${editingBank.id}`, {
          method: "PUT",
          body: jsonBody({
            bankName,
            accountNumber: accountNumber.trim(),
            accountHolder: accountHolder.trim(),
          }),
        });
        toast("Rekening bank berhasil diperbarui");
      } else {
        await api("/api/seller/bank-accounts", {
          method: "POST",
          body: jsonBody({
            bankName,
            accountNumber: accountNumber.trim(),
            accountHolder: accountHolder.trim(),
          }),
        });
        toast("Rekening bank berhasil ditambahkan");
      }
      setOpenBank(false);
      setEditingBank(null);
      setAccountNumber("");
      setAccountHolder("");
      loadPayoutsAndBanks();
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan rekening bank ke server."
      );
    } finally {
      setSavingBank(false);
    }
  };

  const jadikanRekeningUtama = async (b: BankItem) => {
    setSavingBank(true);
    try {
      await api(`/api/seller/bank-accounts/${b.id}`, {
        method: "PUT",
        body: jsonBody({ isPrimary: true }),
      });
      toast("Rekening utama berhasil diganti");
      loadPayoutsAndBanks();
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : "Gagal mengganti rekening utama."
      );
    } finally {
      setSavingBank(false);
    }
  };

  const hapusRekening = async () => {
    if (!deletingBank) return;
    setSavingBank(true);
    try {
      await api(`/api/seller/bank-accounts/${deletingBank.id}`, {
        method: "DELETE",
      });
      toast("Rekening bank berhasil dihapus");
      setDeletingBank(null);
      loadPayoutsAndBanks();
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : "Gagal menghapus rekening bank."
      );
    } finally {
      setSavingBank(false);
    }
  };

  const tarikDana = async () => {
    if (escrowSummary.released <= 0) {
      toast("Tidak ada saldo yang siap dicairkan.");
      return;
    }
    try {
      const res = await api<{ message: string }>("/api/seller/payouts/withdraw", {
        method: "POST",
      });
      toast(res.message);
      loadPayoutsAndBanks();
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : "Gagal memproses pencairan dana ke server."
      );
    }
  };

  // Kolom Tabel Pembayaran Masuk Midtrans
  const paymentColumns: Column<TablePaymentItem>[] = [
    {
      header: "Waktu",
      cell: (r) => (
        <span className="text-xs text-primary-600">
          {new Date(r.createdAt).toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
    {
      header: "ID Order & Transaksi",
      cell: (r) => (
        <div>
          <p className="font-bold text-primary-900">{r.order.orderCode}</p>
          <p className="font-mono text-[11px] text-primary-400">{r.midtransOrderId}</p>
        </div>
      ),
    },
    {
      header: "Pembeli & Alamat",
      cell: (r) => (
        <div className="max-w-[220px]">
          <p className="font-semibold text-primary-800">
            {r.order.recipientName || r.order.buyer?.name || "Pembeli"}
          </p>
          <p className="text-xs text-primary-400">
            {r.order.recipientPhone || "-"}
          </p>
          {r.order.shippingAddress && (
            <p className="mt-0.5 text-[11px] text-primary-600 line-clamp-2" title={r.order.shippingAddress}>
              {r.order.shippingAddress}
            </p>
          )}
        </div>
      ),
    },
    {
      header: "Ikan & Jumlah",
      cell: (r) => {
        const items = r.order.items;
        if (!items || items.length === 0) {
          return <span className="text-xs text-primary-400">Ikan Cupang</span>;
        }
        return (
          <div className="max-w-[220px]">
            {items.map((it, idx) => (
              <div key={idx} className="mb-1 last:mb-0">
                <p className="text-xs font-medium text-primary-900 leading-tight">
                  {it.productName || it.product?.name || "Ikan Cupang"}
                </p>
                <p className="text-[11px] text-primary-500">
                  {it.quantity} ekor {it.gradeLabel ? `· ${it.gradeLabel}` : ""}
                </p>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      header: "Nominal",
      cell: (r) => <b className="text-primary-900">{rp(r.grossAmount)}</b>,
    },
    {
      header: "Metode",
      cell: (r) => (
        <span className="rounded-md bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700">
          {r.paymentType ? r.paymentType.toUpperCase().replace("_", " ") : "MIDTRANS SNAP"}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (r) => {
        if (r.status === "PAID") {
          return <Pill tone="green">Lunas (PAID)</Pill>;
        }
        if (r.status === "PENDING") {
          return <Pill tone="gold">Menunggu Bayar</Pill>;
        }
        if (r.status === "EXPIRED") {
          return <Pill tone="gold">Kedaluwarsa</Pill>;
        }
        return <Pill tone="red">Gagal / Batal</Pill>;
      },
    },
    {
      header: "Invoice",
      cell: (r) => (
        <Link
          href={`/invoice/${r.order.id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-primary-200 bg-white px-2.5 py-1 text-xs font-semibold text-primary-700 shadow-sm transition hover:bg-primary-50 hover:text-primary-900"
        >
          <FileText size={13} className="text-primary-500" />
          Invoice
        </Link>
      ),
    },
  ];

  return (
    <>
      <Topbar
        title="Pembayaran Masuk"
        subtitle="Pantau transaksi payment gateway Midtrans dan kelola dana escrow tambak"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Realtime Sync
            </div>
            <Button
              variant="outline"
              onClick={() => {
                loadPayments();
                loadPayoutsAndBanks();
              }}
              disabled={loadingPayments}
            >
              <RefreshCw size={15} className={loadingPayments ? "animate-spin" : ""} />
              Segarkan
            </Button>
            <Button onClick={tarikDana}>
              <ArrowUpRight size={16} /> Tarik Dana ({rp(escrowSummary.released)})
            </Button>
          </div>
        }
      />

      {/* Kartu Ringkasan Pembayaran Midtrans */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          variant="blue"
          label="Total Pembayaran Masuk"
          value={rp(summary.totalPaid)}
          note={`${summary.countPaid} pesanan terverifikasi lunas`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Menunggu Pembayaran"
          value={`${summary.countPending} Transaksi`}
          note="Menunggu transfer pembeli"
          icon={Clock}
        />
        <StatCard
          label="Gagal / Kedaluwarsa"
          value={`${summary.countFailedExpired} Transaksi`}
          note="Batal atau melewati batas waktu"
          icon={ShieldAlert}
        />
        <StatCard
          label="Saldo Escrow Siap Tarik"
          value={rp(escrowSummary.released)}
          note={banks[0] ? `${banks[0].bankName} • ${banks[0].accountNumber}` : "Rekening Utama"}
          icon={Wallet}
        />
      </div>

      {/* Tab Navigasi */}
      <div className="mb-4 flex border-b border-primary-100">
        <button
          onClick={() => setActiveTab("payments")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition ${
            activeTab === "payments"
              ? "border-primary-600 text-primary-800"
              : "border-transparent text-primary-400 hover:text-primary-600"
          }`}
        >
          <Receipt size={17} />
          Daftar Pembayaran Midtrans Masuk
        </button>
        <button
          onClick={() => setActiveTab("payouts")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition ${
            activeTab === "payouts"
              ? "border-primary-600 text-primary-800"
              : "border-transparent text-primary-400 hover:text-primary-600"
          }`}
        >
          <Landmark size={17} />
          Rekening Bank & Pencairan Escrow
        </button>
      </div>

      {activeTab === "payments" && (
        <>
          {/* Filter Bar */}
          <Card className="mb-4 !p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-600">
                  <Filter size={14} /> Filter Status:
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-primary-200 bg-white px-3 py-1.5 text-xs font-medium text-primary-700 focus:outline-none focus:ring-1 focus:ring-primary-500"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="PAID">Lunas (PAID)</option>
                  <option value="PENDING">Menunggu (PENDING)</option>
                  <option value="EXPIRED">Kedaluwarsa (EXPIRED)</option>
                  <option value="CANCELLED">Batal / Gagal (CANCELLED)</option>
                </select>

                <div className="flex items-center gap-2 text-xs text-primary-600">
                  <span>Dari:</span>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="rounded-lg border border-primary-200 bg-white px-2.5 py-1 text-xs text-primary-700"
                  />
                  <span>Sampai:</span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="rounded-lg border border-primary-200 bg-white px-2.5 py-1 text-xs text-primary-700"
                  />
                </div>
              </div>

              {(statusFilter !== "ALL" || dateFrom || dateTo) && (
                <button
                  onClick={resetFilter}
                  className="flex items-center gap-1 text-xs font-medium text-primary-500 hover:text-primary-800"
                >
                  <RotateCcw size={12} /> Reset Filter
                </button>
              )}
            </div>
          </Card>

          {/* Tabel Pembayaran */}
          <Card className="!p-2">
            <DataTable<TablePaymentItem>
              columns={paymentColumns}
              rows={payments.map((p) => ({ ...p, id: String(p.id) }))}
              empty={
                loadingPayments
                  ? "Memuat transaksi pembayaran..."
                  : "Belum ada transaksi pembayaran masuk."
              }
            />
          </Card>
        </>
      )}

      {activeTab === "payouts" && (
        <>
          <Card className="mb-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-primary-900">Rekening Pencairan Tambak</h3>
                <p className="text-xs text-primary-500">
                  Rekening tujuan transfer ketika dana escrow pesanan selesai dicairkan.
                </p>
              </div>
              <Button variant="outline" onClick={openAddBankModal}>
                <Plus size={15} /> Tambah Rekening
              </Button>
            </div>
            {banks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-primary-200 p-6 text-center text-xs text-primary-400">
                Belum ada rekening pencairan tersimpan. Klik{" "}
                <b>+ Tambah Rekening</b> untuk menambahkan rekening tujuan.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {banks.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-100 bg-primary-50/40 p-3.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-primary-900">
                          {b.bankName} — {b.accountNumber}
                        </p>
                        {b.isPrimary && <Pill tone="blue">Utama</Pill>}
                      </div>
                      <p className="text-xs text-primary-500">a.n. {b.accountHolder}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {!b.isPrimary && (
                        <button
                          type="button"
                          disabled={savingBank}
                          onClick={() => jadikanRekeningUtama(b)}
                          className="rounded-lg border border-primary-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-primary-700 transition hover:bg-primary-50 disabled:opacity-50"
                        >
                          Jadikan Utama
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={savingBank}
                        onClick={() => openEditBankModal(b)}
                        title="Ganti / Ubah Rekening"
                        aria-label="Ganti / Ubah Rekening"
                        className="grid h-8 w-8 place-items-center rounded-lg border border-primary-200 bg-white text-primary-600 transition hover:bg-primary-50 disabled:opacity-50"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={savingBank}
                        onClick={() => setDeletingBank(b)}
                        title="Hapus Rekening"
                        aria-label="Hapus Rekening"
                        className="grid h-8 w-8 place-items-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="!p-4">
            <h3 className="mb-2 font-semibold text-primary-900">Ringkasan Dana Escrow Tambak</h3>
            <div className="grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-primary-100 bg-white p-3">
                <p className="text-primary-400">Dana Masih Tertahan (Dalam Pengiriman)</p>
                <p className="text-base font-bold text-amber-600">
                  {rp(escrowSummary.inEscrow)}
                </p>
              </div>
              <div className="rounded-lg border border-primary-100 bg-white p-3">
                <p className="text-primary-400">Saldo Escrow Siap Tarik</p>
                <p className="text-base font-bold text-primary-800">
                  {rp(escrowSummary.released)}
                </p>
              </div>
              <div className="rounded-lg border border-primary-100 bg-white p-3">
                <p className="text-primary-400">Total Sudah Dicairkan</p>
                <p className="text-base font-bold text-emerald-600">
                  {rp(escrowSummary.disbursed)}
                </p>
              </div>
            </div>
          </Card>
        </>
      )}

      {/* Modal Tambah / Ubah Rekening */}
      <Modal
        open={openBank}
        onClose={() => {
          if (savingBank) return;
          setOpenBank(false);
          setEditingBank(null);
        }}
        title={
          editingBank
            ? "Ganti / Ubah Rekening Pencairan"
            : "Tambah Rekening Pencairan"
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={savingBank}
              onClick={() => {
                setOpenBank(false);
                setEditingBank(null);
              }}
            >
              Batal
            </Button>
            <Button onClick={simpanRekening} disabled={savingBank}>
              {savingBank
                ? "Menyimpan..."
                : editingBank
                  ? "Simpan Perubahan"
                  : "Simpan Rekening"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Nama Bank">
            <select
              className="input"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            >
              <option value="BCA">BCA</option>
              <option value="BNI">BNI</option>
              <option value="BRI">BRI</option>
              <option value="Mandiri">Bank Mandiri</option>
              <option value="BSI">BSI (Bank Syariah Indonesia)</option>
            </select>
          </FormField>
          <FormField label="Nomor Rekening">
            <input
              className="input"
              placeholder="Contoh: 8820192841"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />
          </FormField>
          <FormField label="Nama Pemilik Rekening">
            <input
              className="input"
              placeholder="Sesuai buku tabungan"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>

      {/* Modal Konfirmasi Hapus Rekening */}
      <Modal
        open={!!deletingBank}
        onClose={() => !savingBank && setDeletingBank(null)}
        title="Hapus Rekening Pencairan?"
        subtitle={
          deletingBank
            ? `${deletingBank.bankName} — ${deletingBank.accountNumber} (a.n. ${deletingBank.accountHolder})`
            : ""
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={savingBank}
              onClick={() => setDeletingBank(null)}
            >
              Batal
            </Button>
            <Button
              disabled={savingBank}
              onClick={hapusRekening}
              className="!bg-red-600 hover:!bg-red-700"
            >
              {savingBank ? "Menghapus..." : "Ya, Hapus Rekening"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-primary-600">
          Rekening yang dihapus tidak dapat digunakan lagi untuk pencairan dana
          escrow. Jika rekening ini berstatus <b>Utama</b>, sistem otomatis
          memindahkan status utama ke rekening lain yang tersisa.
        </p>
      </Modal>
    </>
  );
}
