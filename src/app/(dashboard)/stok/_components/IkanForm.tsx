"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Toggle from "@/components/Toggle";
import { useToast } from "@/components/Toast";
import { Check, Loader2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import FormField from "@/components/FormField";
import { Button, Card } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api, jsonBody } from "@/lib/api";
import type { Grade, Ikan } from "@/lib/types";
import {
  GRADE_TO_BACKEND,
  type ApiCategory,
  type ApiProduct,
} from "@/lib/products";
import MediaUploader, { type MediaItem } from "./MediaUploader";
import AiScanner, { type HasilScanGemini } from "./AiScanner";

function ekstrakJenis(nama: string): string {
  const bersih = nama.replace(/^cupang\s+/i, "").trim();
  const kataPertama = bersih.split(/\s+/)[0];
  if (!kataPertama) return "Lainnya";
  return kataPertama.charAt(0).toUpperCase() + kataPertama.slice(1);
}

export default function IkanForm({ ikan }: { ikan?: Ikan }) {
  const router = useRouter();
  const toast = useToast();
  const { addIkan, updateIkan } = useDashboardData();

  const [media, setMedia] = useState<MediaItem[]>([]);
  const [nama, setNama] = useState(ikan?.nama ?? "");
  const [grade, setGrade] = useState<Grade>(ikan?.grade ?? "A");
  const [usia, setUsia] = useState(ikan ? String(ikan.usia) : "");
  const [stok, setStok] = useState(ikan ? String(ikan.stok) : "");
  const [harga, setHarga] = useState(ikan ? String(ikan.harga) : "");
  const [varian, setVarian] = useState(ikan?.varian ?? "");
  const [kesehatan, setKesehatan] = useState(ikan?.kesehatan ?? "");
  const [publish, setPublish] = useState(ikan?.publish ?? true);
  const [fotoUrl, setFotoUrl] = useState<string>(ikan?.fotoUrl ?? "");
  const [catatan, setCatatan] = useState("");
  const [saving, setSaving] = useState(false);

  // Categories from API
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [categoryId, setCategoryId] = useState<number>(0);

  // Load categories on mount
  useEffect(() => {
    api<{ data: ApiCategory[] }>("/api/categories")
      .then((r) => {
        if (r.data?.length) {
          setCategories(r.data);
          if (!categoryId) setCategoryId(r.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (ikan) {
      setNama(ikan.nama);
      setGrade(ikan.grade);
      setUsia(String(ikan.usia));
      setStok(String(ikan.stok));
      setHarga(String(ikan.harga));
      setVarian(ikan.varian);
      setKesehatan(ikan.kesehatan);
      setPublish(ikan.publish);
      setFotoUrl(ikan.fotoUrl ?? "");
      if (ikan.categoryId) setCategoryId(ikan.categoryId);
      if (ikan.fotoUrl && media.length === 0) {
        setMedia([
          {
            id: `foto-${ikan.id}`,
            name: ikan.nama,
            url: ikan.fotoUrl,
            type: "image",
            size: 0,
          },
        ]);
      }
    }
  }, [ikan]);

  const edit = !!ikan;

  const fotoPertama = media.find((m) => m.type === "image")?.file ?? null;

  const handleMediaChange = (items: MediaItem[]) => {
    setMedia(items);
    const img = items.find((m) => m.type === "image");
    if (img?.file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        if (base64) setFotoUrl(base64);
      };
      reader.readAsDataURL(img.file);
    } else if (img?.url) {
      setFotoUrl(img.url);
    }
  };

  const handleHasilScan = (hasil: HasilScanGemini, fileScanned?: File | null) => {
    if (!hasil.is_fish || hasil.is_betta === false) return;

    const jenis = hasil.jenis_ikan?.trim() || "";
    const pola = hasil.pola_warna?.trim() || "";
    const namaLengkap =
      pola && !jenis.toLowerCase().includes(pola.toLowerCase())
        ? `${jenis} ${pola}`
        : jenis;

    if (namaLengkap) {
      setNama(namaLengkap);

      // Auto-select category based on AI result
      if (categories.length > 0) {
        const lower = namaLengkap.toLowerCase();
        const matched = categories.find((c) =>
          lower.includes(c.name.toLowerCase()) ||
          lower.includes(c.slug.toLowerCase())
        );
        if (matched) setCategoryId(matched.id);
      }
    }
    if (hasil.grade) {
      setGrade(hasil.grade);
    }
    if (hasil.kesehatan) {
      setKesehatan(hasil.kesehatan);
    }

    // Ambil foto hasil scan agar langsung tampil di tabel stok
    if (fileScanned) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        if (base64) {
          setFotoUrl(base64);
        }
      };
      reader.readAsDataURL(fileScanned);

      // Masukkan juga ke card Foto / Video Ikan jika masih kosong
      if (media.length === 0) {
        setMedia([
          {
            id: `scan-${Date.now()}`,
            name: fileScanned.name,
            url: URL.createObjectURL(fileScanned),
            type: "image",
            size: fileScanned.size,
            file: fileScanned,
          },
        ]);
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const namaTrim = nama.trim();
    if (!namaTrim) {
      toast("Nama / jenis ikan wajib diisi");
      return;
    }

    const stokNum = Math.max(0, Number(stok) || 0);
    const usiaNum = Math.max(1, Number(usia) || 1);
    const hargaNum = Math.max(1000, Number(harga) || 1000);

    // Determine categoryId: use selected or first available
    const catId = categoryId || categories[0]?.id;
    if (!catId) {
      toast("Kategori belum tersedia. Pastikan backend berjalan.");
      return;
    }

    const backendGrade = GRADE_TO_BACKEND[grade] ?? "PET";

    const body = {
      name: namaTrim,
      categoryId: catId,
      grade: backendGrade,
      ageMonths: usiaNum,
      price: hargaNum,
      stock: stokNum,
      listed: publish,
      tankLocation: varian.trim() || undefined,
      healthDescription: kesehatan.trim() || undefined,
      notes: catatan.trim() || undefined,
    };

    setSaving(true);
    const uploadMediaFiles = async (productId: number | string, files: File[]) => {
      if (files.length === 0) return;

      const signRes = await api<{
        data: {
          cloudName: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        } | null;
      }>("/api/seller/media/sign", { method: "POST" }).catch(() => ({ data: null }));

      if (signRes.data) {
        const sig = signRes.data;
        const uploaded: Array<{ url: string; type: "PHOTO" | "VIDEO" }> = [];
        for (const f of files) {
          const isVideo =
            f.type.startsWith("video/") ||
            /\.(mp4|mov|webm|mkv|avi|3gp|m4v)$/i.test(f.name);
          const fd = new FormData();
          fd.append("file", f);
          fd.append("api_key", sig.apiKey);
          fd.append("timestamp", String(sig.timestamp));
          fd.append("signature", sig.signature);
          fd.append("folder", sig.folder);

          const res = await fetch(
            `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`,
            { method: "POST", body: fd }
          );
          const json = await res.json().catch(() => ({}));
          if (!res.ok || !json.secure_url) {
            throw new Error(
              json?.error?.message || `Gagal mengunggah ${f.name} ke Cloudinary.`
            );
          }
          uploaded.push({
            url: json.secure_url,
            type: isVideo ? "VIDEO" : "PHOTO",
          });
        }

        await api(`/api/seller/products/${productId}/media-urls`, {
          method: "POST",
          body: jsonBody({ media: uploaded }),
        });
        return;
      }

      const formData = new FormData();
      files.forEach((f) => formData.append("files", f));
      await api(`/api/seller/products/${productId}/media`, {
        method: "POST",
        body: formData,
      });
    };

    try {
      if (edit && ikan) {
        // Update existing product
        const numericId = ikan.id;
        if (/^\d+$/.test(numericId)) {
          await api<{ data: ApiProduct }>(`/api/seller/products/${numericId}`, {
            method: "PUT",
            body: jsonBody(body),
          });

          // Upload new media files if any
          const filesToUpload = media
            .map((m) => m.file)
            .filter((f): f is File => Boolean(f));
          await uploadMediaFiles(numericId, filesToUpload);
        }

        updateIkan(ikan.id, {
          nama: namaTrim,
          grade,
          usia: usiaNum,
          stok: stokNum,
          harga: hargaNum,
          publish,
          varian: varian.trim() || "Akuarium A-01 · Sortir",
          kesehatan: kesehatan.trim(),
          fotoUrl: fotoUrl || undefined,
          categoryId: catId,
        });

        toast("Perubahan data ikan disimpan");
      } else {
        // Create new product
        const result = await api<{ data: ApiProduct }>("/api/seller/products", {
          method: "POST",
          body: jsonBody(body),
        });

        const newProductId = result.data.id;

        // Upload media files if any
        const filesToUpload = media
          .map((m) => m.file)
          .filter((f): f is File => Boolean(f));
        await uploadMediaFiles(newProductId, filesToUpload);

        toast("Data ikan baru berhasil ditambahkan");
      }

      router.push("/stok");
    } catch (err: any) {
      const msg =
        err?.message || "Gagal menyimpan data. Pastikan backend berjalan dan Anda sudah login.";
      toast(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar
        title={edit ? "Edit Data Ikan" : "Tambah Data Ikan Baru"}
        subtitle={`Manajemen Stok · ${edit ? ikan.nama : "Tambah Baru"}`}
      />
      <form
        onSubmit={handleSubmit}
        className="grid gap-4 lg:grid-cols-[340px_1fr]"
      >
        <div className="space-y-4 self-start">
          <MediaUploader value={media} onChange={handleMediaChange} />
          <AiScanner
            fileFoto={fotoPertama}
            onHasil={handleHasilScan}
            onTerapkan={setKesehatan}
          />
        </div>
        <Card>
          <h3 className="mb-4 font-semibold">Detail Ikan</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Jenis ikan">
              <input
                className="input"
                placeholder="cth. Cupang Halfmoon Merah"
                value={nama}
                onChange={e => setNama(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Grade">
              <select
                className="input"
                value={grade}
                onChange={e => setGrade(e.target.value as Grade)}
              >
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
            </FormField>
            {categories.length > 0 && (
              <FormField label="Kategori">
                <select
                  className="input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField label="Usia (bulan)">
              <input
                className="input"
                type="number"
                min={1}
                placeholder="cth. 4"
                value={usia}
                onChange={e => setUsia(e.target.value)}
              />
            </FormField>
            <FormField label="Jumlah stok (ekor)">
              <input
                className="input"
                type="number"
                min={0}
                placeholder="cth. 330"
                value={stok}
                onChange={e => setStok(e.target.value)}
              />
            </FormField>
            <FormField label="Harga (Rp / ekor)">
              <input
                className="input"
                type="number"
                min={1000}
                placeholder="cth. 85000"
                value={harga}
                onChange={e => setHarga(e.target.value)}
              />
            </FormField>
            <div className="flex items-center justify-between gap-3 self-end rounded-lg border border-primary-100 px-3 py-2">
              <div>
                <p className="text-sm font-medium">Tampilkan di marketplace</p>
                <p className="text-xs text-primary-400">
                  Pembeli bisa melihat dan memesan
                </p>
              </div>
              <Toggle
                checked={publish}
                onChange={setPublish}
                label="Tampilkan di marketplace"
              />
            </div>
            <div className="sm:col-span-2">
              <FormField label="Lokasi akuarium / toples">
                <input
                  className="input"
                  placeholder="cth. Akuarium A-12 · Sortir"
                  value={varian}
                  onChange={e => setVarian(e.target.value)}
                />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label="Deskripsi kesehatan ikan">
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Kondisi sirip, aktivitas, warna, dan nafsu makan"
                  value={kesehatan}
                  onChange={e => setKesehatan(e.target.value)}
                />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label="Catatan tambahan">
                <textarea
                  className="input"
                  rows={2}
                  placeholder="Opsional"
                  value={catatan}
                  onChange={e => setCatatan(e.target.value)}
                />
              </FormField>
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Check size={16} />
                  {edit ? "Simpan Perubahan" : "Simpan Data"}
                </>
              )}
            </Button>
          </div>
        </Card>
      </form>
    </>
  );
}
