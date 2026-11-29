"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import { Loader2 } from "lucide-react";
import KlaimDetailView from "../_components/KlaimDetailView";
import { useDashboardData, claimToKlaim } from "@/components/DashboardDataProvider";
import { klaimList } from "@/lib/mock-data";
import { api } from "@/lib/api";
import type { Klaim } from "@/lib/types";

export default function DetailKlaimPage({ params }: { params: { id: string } }) {
  const { klaim: ctxKlaim } = useDashboardData();
  const foundInContext =
    ctxKlaim.find(x => x.id === params.id) ||
    klaimList.find(x => x.id === params.id);

  const [klaim, setKlaim] = useState<Klaim | null>(foundInContext || null);
  const [loading, setLoading] = useState(!foundInContext);

  useEffect(() => {
    const cleanId = params.id.replace(/\D/g, "");
    if (cleanId) {
      api<{ data: any }>(`/api/claims/${cleanId}`)
        .then((res) => {
          if (res?.data) {
            setKlaim(claimToKlaim(res.data));
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (!klaim) notFound();
  return <KlaimDetailView klaim={klaim} />;
}
