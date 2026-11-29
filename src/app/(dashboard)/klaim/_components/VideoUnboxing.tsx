"use client";
import { Play } from "lucide-react";
import { Card } from "@/components/ui";
import { fileUrl } from "@/lib/api";

export default function VideoUnboxing({ src }: { src?: string }) {
  const fullSrc = src ? fileUrl(src) : undefined;
  return (
    <Card>
      <h3 className="mb-1 font-semibold text-primary-950">Pemutar Video Unboxing</h3>
      <p className="mb-3 text-sm text-primary-500">Video dari pembeli saat membuka paket tanpa terputus</p>
      {fullSrc ? (
        <video
          key={fullSrc}
          controls
          preload="metadata"
          src={fullSrc}
          className="aspect-video w-full rounded-lg bg-primary-950 object-contain shadow-sm"
        />
      ) : (
        <div className="grid aspect-video place-items-center rounded-lg bg-primary-950">
          <div className="text-center text-primary-300">
            <Play size={36} className="mx-auto mb-2 opacity-60 text-white" />
            <p className="text-xs font-medium">Video unboxing siap diputar jika dilampirkan</p>
          </div>
        </div>
      )}
    </Card>
  );
}
