"use client";
import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import IkanForm from "../../_components/IkanForm";
import { useDashboardData } from "@/components/DashboardDataProvider";
import { api } from "@/lib/api";
import { toIkan, type ApiProduct } from "@/lib/products";
import type { Ikan } from "@/lib/types";

export default function EditIkanPage({ params }: { params: { id: string } }) {
  const { ikan: contextIkan } = useDashboardData();
  const [ikan, setIkan] = useState<Ikan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (/^\d+$/.test(params.id)) {
      api<{ data: ApiProduct }>(`/api/seller/products/${params.id}`)
        .then((res) => {
          if (res.data) {
            setIkan(toIkan(res.data));
          } else {
            setError(true);
          }
        })
        .catch(() => {
          const target = contextIkan.find((i) => i.id === params.id);
          if (target) {
            setIkan(target);
          } else {
            setError(true);
          }
        })
        .finally(() => setLoading(false));
    } else {
      const target = contextIkan.find((i) => i.id === params.id);
      if (target) {
        setIkan(target);
      } else {
        setError(true);
      }
      setLoading(false);
    }
  }, [params.id, contextIkan]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !ikan) {
    return notFound();
  }

  return <IkanForm ikan={ikan} />;
}