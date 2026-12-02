import { api, jsonBody } from "./api";

interface CloudinarySignData {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/**
 * Mengunggah berkas foto/video produk ke Cloudinary via signed direct upload
 * (atau fallback ke endpoint multipart lokal saat Cloudinary belum dikonfigurasi).
 */
export async function uploadProductMediaFiles(
  productId: number | string,
  files: File[]
): Promise<void> {
  if (files.length === 0) return;

  const signRes = await api<{ data: CloudinarySignData | null }>(
    "/api/seller/media/sign",
    { method: "POST" }
  ).catch(() => ({ data: null }));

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
}
