"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Gavel,
  Plus,
  ArrowLeft,
  Loader2,
  Video,
  UploadCloud,
  Eye,
  Play,
  Sparkles,
  CheckCircle2,
  Film,
} from "lucide-react";
import FormField from "@/components/FormField";
import { Badge, Button, Card } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api, jsonBody } from "@/lib/api";
import { toIkan, type ApiProduct } from "@/lib/products";
import { toSesiLelang, type ApiAuction } from "@/lib/auctions";
import type { Ikan } from "@/lib/types";

const rp = (n: number) => "Rp " + n.toLocaleString("id-ID");

interface LelangFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function LelangForm({ onSuccess, onCancel }: LelangFormProps) {
  const { ikan: ctxIkanList, addSesi } = useDashboardData();
  const toast = useToast();
  const [stokIkan, setStokIkan] = useState<Ikan[]>(ctxIkanList);
  const [loadingStok, setLoadingStok] = useState(true);

  // Ambil daftar ikan riil dari database
  useEffect(() => {
    api<{ data: ApiProduct[] }>("/api/seller/products?limit=100")
      .then((r) => {
        if (r.data && r.data.length > 0) {
          setStokIkan(r.data.map(toIkan));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingStok(false));
  }, []);

  const [produk, setProduk] = useState("");
  const [harga, setHarga] = useState(28000);
  const [kelipatan, setKelipatan] = useState(2000);
  const [durasi, setDurasi] = useState("2 jam");
  const [deskripsi, setDeskripsi] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [customVideoPreview, setCustomVideoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (stokIkan.length > 0 && (!produk || !stokIkan.some(i => i.id === produk))) {
      setProduk(stokIkan[0].id);
    }
  }, [stokIkan, produk]);

  useEffect(() => {
    setVideoFile(null);
    setCustomVideoPreview(null);
  }, [produk]);

  const ikan = stokIkan.find(i => i.id === produk) ?? stokIkan[0];
  const activeVideo = customVideoPreview || ikan?.videoUrl;

  const buatSesi = async (status: "Live" | "Draft") => {
    if (!ikan) {
      toast("Pilih ikan dari stok terlebih dahulu.");
      return;
    }
    const detik =
      durasi === "24 jam" ? 86400 : durasi === "6 jam" ? 21600 : 7200;

    const now = new Date();
    const startsAt = now.toISOString();
    const endsAt = new Date(now.getTime() + detik * 1000).toISOString();

    setSubmitting(true);
    try {
      if (/^\d+$/.test(ikan.id)) {
        // Jika penjual mengunggah file video baru khusus untuk ikan ini, simpan ke media produk terlebih dahulu
        if (videoFile) {
          try {
            const formData = new FormData();
            formData.append("files", videoFile);
            await api(`/api/seller/products/${ikan.id}/media`, {
              method: "POST",
              body: formData,
            });
          } catch {
            // Abaikan error media agar proses lelang tetap berlanjut
          }
        }

        const res = await api<{ data: ApiAuction }>("/api/seller/auctions", {
          method: "POST",
          body: jsonBody({
            productId: Number(ikan.id),
            quantity: 1,
            startPrice: Math.max(1000, harga),
            bidIncrement: Math.max(500, kelipatan),
            startsAt,
            endsAt,
            publishNow: status === "Live",
          }),
        });

        if (res.data) {
          const sesiBaru = toSesiLelang(res.data);
          addSesi({
            ...sesiBaru,
            videoUrl: activeVideo || sesiBaru.videoUrl,
            fotoUrl: ikan.fotoUrl || sesiBaru.fotoUrl,
          });
        }
      } else {
        const newId = `L-${Math.floor(107 + Math.random() * 890)}`;
        addSesi({
          id: newId,
          produk: ikan.nama.replace(/^Cupang\s+/i, ""),
          grade: ikan.grade,
          hargaAwal: Math.max(1000, harga),
          kelipatan: Math.max(500, kelipatan),
          status,
          sisaDetik: status === "Live" ? detik : 0,
          jadwal:
            status === "Live" ? "Mulai sekarang" : "Draft · Belum dijadwalkan",
          bids: [],
          videoUrl: activeVideo,
          fotoUrl: ikan.fotoUrl,
        });
      }

      toast(
        status === "Live"
          ? "Sesi lelang berhasil dimulai dan tersimpan di database!"
          : "Sesi lelang berhasil disimpan sebagai draft di database!"
      );

      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      toast(err?.message || "Gagal membuat sesi lelang.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStok) {
    return (
      <Card className="text-center py-12">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary-500" />
        <p className="mt-2 text-xs text-primary-500">Memuat stok ikan dari database...</p>
      </Card>
    );
  }

  if (!ikan) {
    return (
      <Card className="text-center py-10">
        <p className="text-base font-semibold text-primary-900">
          Belum ada ikan di stok untuk dilelang
        </p>
        <p className="mt-1 text-xs text-primary-500">
          Silakan tambahkan data ikan baru di Manajemen Stok terlebih dahulu.
        </p>
        <Link href="/stok/baru" className="mt-4 inline-block">
          <Button variant="primary">
            <Plus size={15} />
            Tambah Ikan Baru
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-primary-900">Form Detail Lelang</h3>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 text-xs text-primary-500 hover:text-primary-700"
            >
              <ArrowLeft size={13} />
              Kembali ke Daftar
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Pilih Ikan dari Stok">
              <select
                className="input"
                value={produk}
                onChange={e => setProduk(e.target.value)}
              >
                {stokIkan.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.nama} · Grade {i.grade} · {i.stok} ekor tersedia
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Harga Awal (Rp / ekor)">
            <input
              className="input"
              type="number"
              min="1000"
              step="1000"
              value={harga}
              onChange={e => setHarga(+e.target.value)}
            />
          </FormField>
          <FormField label="Kelipatan Bid Minimal (Rp)">
            <input
              className="input"
              type="number"
              min="500"
              step="500"
              value={kelipatan}
              onChange={e => setKelipatan(+e.target.value)}
            />
          </FormField>
          <FormField label="Waktu Mulai">
            <input
              className="input"
              type="datetime-local"
              defaultValue={new Date().toISOString().slice(0, 16)}
            />
          </FormField>
          <FormField label="Durasi Sesi Lelang">
            <select
              className="input"
              value={durasi}
              onChange={e => setDurasi(e.target.value)}
            >
              <option value="2 jam">2 jam (Cepat)</option>
              <option value="6 jam">6 jam (Sedang)</option>
              <option value="24 jam">24 jam (1 Hari Penuh)</option>
            </select>
          </FormField>
          <div className="sm:col-span-2">
            <div className="rounded-xl border border-dashed border-primary-200 bg-primary-50/60 p-3.5 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-primary-900 flex items-center gap-1.5">
                    <Video size={15} className="text-secondary-600" />
                    Video Live Showcase Ikan Cupang
                  </p>
                  <p className="mt-0.5 text-[11px] text-primary-500">
                    Video ini akan otomatis diputar di <b>Aplikasi Mobile</b> saat pembeli menonton sesi live lelang.
                  </p>
                </div>
                {activeVideo && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 shrink-0">
                    <CheckCircle2 size={11} />
                    Video Siap
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-primary-800 shadow-sm border border-primary-200 hover:bg-primary-50 hover:border-primary-300 transition-colors">
                  <UploadCloud size={14} className="text-primary-600" />
                  {activeVideo ? "Ganti Video Live (.mp4)" : "Unggah Video Live (.mp4)"}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith("video/")) {
                        toast("Format file harus berupa video (MP4/WebM).");
                        return;
                      }
                      if (file.size > 25 * 1024 * 1024) {
                        toast("Ukuran berkas video maksimal 25 MB.");
                        return;
                      }
                      setVideoFile(file);
                      setCustomVideoPreview(URL.createObjectURL(file));
                      toast("Video live berhasil dipilih dan dimuat ke pratinjau!");
                    }}
                  />
                </label>

                {videoFile ? (
                  <span className="text-xs text-primary-700 font-medium truncate max-w-[220px]">
                    📹 {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(1)} MB)
                  </span>
                ) : ikan?.videoUrl ? (
                  <span className="text-xs text-emerald-700 flex items-center gap-1">
                    <Film size={12} />
                    Menggunakan video bawaan produk dari stok
                  </span>
                ) : (
                  <span className="text-xs text-primary-400">
                    Opsional · Bila tidak diisi, foto cover produk akan dipakai.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <FormField label="Deskripsi / Catatan Lelang">
              <textarea
                className="input"
                rows={3}
                value={deskripsi}
                onChange={e => setDeskripsi(e.target.value)}
                placeholder="cth. Cupang Giant Blue Rim grade A, kondisi prima dan sehat, siap kirim ke seluruh Indonesia"
              />
            </FormField>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-primary-50 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
              Batal
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => buatSesi("Draft")}
          >
            Simpan Sebagai Draft
          </Button>
          <Button
            type="button"
            variant="gold"
            disabled={submitting}
            onClick={() => buatSesi("Live")}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Gavel size={16} />
                Mulai Lelang Sekarang
              </>
            )}
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col h-full">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-primary-900">Pratinjau Sesi Lelang</h3>
          <span className="text-[11px] font-medium text-primary-500">Live Simulator</span>
        </div>

        {/* Live Video / Media Screen */}
        <div className="relative h-48 w-full rounded-xl overflow-hidden bg-primary-950 flex items-center justify-center border border-primary-800 shadow-inner group">
          {activeVideo ? (
            <video
              key={activeVideo}
              src={activeVideo}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="w-full h-full object-cover"
            />
          ) : ikan.fotoUrl ? (
            <div className="relative w-full h-full">
              <img
                src={ikan.fotoUrl}
                alt={ikan.nama}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-3 text-center">
                <div className="rounded-full bg-black/60 p-2.5 text-white backdrop-blur-sm mb-1.5">
                  <Play size={18} className="translate-x-0.5 text-secondary-400" />
                </div>
                <p className="text-[11px] text-white/90 font-medium">Foto Cover Stok Terpasang</p>
                <p className="text-[10px] text-white/60">Unggah video .mp4 di form untuk memutar video live ikan</p>
              </div>
            </div>
          ) : (
            <div className="relative h-full w-full bg-gradient-to-br from-primary-800 via-primary-900 to-black flex flex-col items-center justify-center p-3 text-white text-center">
              <Video size={28} className="text-primary-300 mb-1 opacity-70" />
              <p className="text-xs font-medium text-primary-200">Video Belum Diunggah</p>
              <p className="text-[10px] text-primary-400">Pilih ikan yang ada foto/videonya dari stok</p>
            </div>
          )}

          {/* Badge Live Merah Berkedip */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-red-600/95 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md pointer-events-none">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            LIVE LELANG
          </div>

          {/* Penonton simulator */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium text-white pointer-events-none">
            <Eye size={11} className="text-white/80" />
            <span>1,2K</span>
          </div>

          {/* Floating Grade Badge */}
          <span className="absolute bottom-12 right-2.5 rounded bg-secondary-400 text-primary-950 font-bold px-2 py-0.5 text-[10px] shadow pointer-events-none">
            Grade {ikan.grade}
          </span>

          {/* Overlay Bar Bawah Video */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-2.5 text-white pointer-events-none">
            <p className="text-[10px] text-primary-200">Stok {ikan.stok} ekor</p>
            <p className="text-xs font-bold truncate drop-shadow">{ikan.nama}</p>
          </div>
        </div>

        <p className="mt-3 font-semibold text-primary-900 truncate">{ikan.nama}</p>
        <p className="text-xs text-primary-500">Betta Farm · Kediri, Jawa Timur</p>

        <div className="mt-3 flex items-center justify-between border-t border-primary-50 pt-2.5">
          <Badge tone="gray">Belum dimulai</Badge>
          <div className="text-right">
            <p className="text-[10px] text-primary-400">Harga Awal</p>
            <b className="text-base text-secondary-700">{rp(harga)}</b>
          </div>
        </div>

        <div className="mt-2 text-xs text-primary-500">
          Kelipatan bid: <span className="font-semibold text-primary-700">{rp(kelipatan)}</span>
        </div>

        <div className="mt-auto pt-3">
          <div className="rounded-lg bg-sky-50 p-2.5 text-[11px] text-sky-800 border border-sky-100 flex items-start gap-2">
            <Sparkles size={14} className="text-sky-600 mt-0.5 shrink-0" />
            <span>
              Video live ini tersinkronisasi otomatis dengan streaming lelang di <b>Aplikasi Mobile eCupFish</b>.
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
