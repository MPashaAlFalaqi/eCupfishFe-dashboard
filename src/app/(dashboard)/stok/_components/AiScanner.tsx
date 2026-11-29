"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, ScanSearch, Sparkles } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/components/Toast";
import { Button, Card } from "@/components/ui";

export interface HasilScanGemini {
  is_fish: boolean;
  is_betta?: boolean;
  jenis_ikan: string;
  pola_warna: string;
  grade: "A" | "B" | "C";
  kesehatan: string;
  confidence: number;
  catatan: string;
}

interface AiScannerProps {
  fileFoto?: File | null;
  onHasil?: (hasil: HasilScanGemini, fileScanned?: File | null) => void;
  onTerapkan?: (teks: string) => void;
}

export default function AiScanner({
  fileFoto,
  onHasil,
  onTerapkan,
}: AiScannerProps) {
  const toast = useToast();
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [hasilScan, setHasilScan] = useState<HasilScanGemini | null>(null);

  const activeFile = localFile ?? (fileFoto instanceof Blob ? (fileFoto as File) : null);

  useEffect(() => {
    if (!activeFile || !(activeFile instanceof Blob)) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(activeFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [activeFile]);

  const handleScan = async () => {
    if (!activeFile) {
      setError("Pilih atau unggah foto ikan terlebih dahulu.");
      return;
    }

    setError("");
    setScanning(true);

    try {
      const formData = new FormData();
      formData.append("image", activeFile);

      const res = await api<{ success: boolean; data: HasilScanGemini }>(
        "/api/ai/classify",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = res.data;
      if (!data) {
        throw new Error("Respon tidak memiliki data.");
      }

      if (!data.is_fish || data.is_betta === false) {
        setHasilScan(null);
        setError(
          data.catatan ||
            (data.is_fish && data.jenis_ikan
              ? `Foto terdeteksi sebagai ${data.jenis_ikan}, bukan ikan cupang hias. Silakan unggah foto ikan cupang yang jelas.`
              : "Foto yang diunggah bukan ikan cupang. Silakan unggah foto ikan cupang yang jelas.")
        );
        return;
      }

      setHasilScan(data);
      onHasil?.(data, activeFile);

      if (data.kesehatan) {
        onTerapkan?.(data.kesehatan);
      }

      toast("Foto berhasil dipindai dan data terisi otomatis");
    } catch (err) {
      setHasilScan(null);
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal memindai foto ikan. Pastikan server backend aktif."
      );
    } finally {
      setScanning(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-secondary-600" />
            <h3 className="font-semibold">Deteksi Otomatis Foto Ikan</h3>
          </div>
          <p className="text-xs text-primary-500">
            Analisis foto untuk mengisi jenis ikan, grade, dan kondisi kesehatan.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleScan}
          disabled={!activeFile || scanning}
          className="!bg-primary-950 hover:!bg-primary-900"
        >
          {scanning ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Memindai...</span>
            </>
          ) : (
            <>
              <ScanSearch size={16} />
              <span>Pindai Foto</span>
            </>
          )}
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-primary-100 bg-primary-50/50 p-3">
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Pratinjau foto ikan"
            className="h-14 w-14 rounded-lg border border-primary-100 object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          {activeFile && (
            <p className="mb-1 truncate text-xs font-medium text-primary-700">
              {activeFile.name}
            </p>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setLocalFile(f);
              setError("");
              setHasilScan(null);
            }}
            className="text-xs text-primary-600 file:mr-2 file:rounded-md file:border-0 file:bg-primary-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-primary-800 hover:file:bg-primary-200"
          />
        </div>
      </div>

      {hasilScan && hasilScan.is_fish && hasilScan.is_betta !== false && (
        <div className="mt-3 space-y-1.5 rounded-lg border border-primary-100 bg-primary-50/70 p-3 text-xs">
          <div className="flex items-center justify-between font-semibold">
            <span className="flex items-center gap-1.5 text-primary-950">
              <CheckCircle2 size={14} className="text-secondary-600" />
              {hasilScan.jenis_ikan || "Ikan Cupang"}
            </span>
            <span className="rounded-full bg-secondary-100 px-2 py-0.5 text-[11px] font-bold text-secondary-800">
              {Math.round(hasilScan.confidence <= 1 ? hasilScan.confidence * 100 : hasilScan.confidence)}% Akurasi
            </span>
          </div>
          <div className="flex flex-wrap gap-x-2 text-[11px] text-primary-600">
            <span>
              Pola: <strong className="text-primary-800">{hasilScan.pola_warna || "-"}</strong>
            </span>
            <span>·</span>
            <span>
              Grade: <strong className="text-primary-800">{hasilScan.grade}</strong>
            </span>
          </div>
          <p className="border-t border-primary-100 pt-1 text-[11px] text-primary-500">
            Hasil ini hanya estimasi visual dan dapat Anda ubah sebelum disimpan.
          </p>
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-600">
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}
    </Card>
  );
}
