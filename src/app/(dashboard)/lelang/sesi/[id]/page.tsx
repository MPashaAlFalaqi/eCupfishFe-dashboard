"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import MonitorLelang from "../_components/MonitorLelang";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { sesiList } from "@/lib/mock-data";
import { api } from "@/lib/api";
import { toSesiLelang, type ApiAuction } from "@/lib/auctions";
import type { SesiLelang } from "@/lib/types";

export default function MonitorPage({ params }: { params: { id: string } }) {
  const { sesi: ctxSesi } = useDashboardData();
  const [sesi, setSesi] = useState<SesiLelang | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (/^\d+$/.test(params.id)) {
      api<{ data: ApiAuction }>(`/api/auctions/${params.id}`)
        .then((r) => {
          if (r.data) {
            setSesi(toSesiLelang(r.data));
          }
        })
        .catch(() => {
          const found =
            ctxSesi.find(s => s.id === params.id) ||
            sesiList.find(s => s.id === params.id);
          if (found) setSesi(found);
        })
        .finally(() => setLoading(false));
    } else {
      const found =
        ctxSesi.find(s => s.id === params.id) ||
        sesiList.find(s => s.id === params.id);
      if (found) setSesi(found);
      setLoading(false);
    }
  }, [params.id, ctxSesi]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!sesi) notFound();
  return <MonitorLelang sesi={sesi} />;
}
