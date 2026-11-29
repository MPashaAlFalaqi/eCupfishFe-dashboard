"use client";

import { useState } from "react";
import { Plus, ListFilter } from "lucide-react";
import Topbar from "@/components/Topbar";
import { Button } from "@/components/ui";
import { useDashboardData } from "@/components/DashboardDataProvider";
import LelangForm from "./_components/LelangForm";
import SesiView from "./sesi/_components/SesiView";

export default function LelangPage() {
  const [activeTab, setActiveTab] = useState<"daftar" | "tambah">("daftar");
  const { sesi } = useDashboardData();

  return (
    <>
      <Topbar
        title="Lelang Ikan Cupang"
        subtitle={
          activeTab === "daftar"
            ? "Pantau dan kelola seluruh sesi lelang: live, terjadwal, draft, dan selesai"
            : "Formulir pembuatan sesi lelang cupang baru untuk pembeli"
        }
        action={
          activeTab === "daftar" ? (
            <Button variant="gold" onClick={() => setActiveTab("tambah")}>
              <Plus size={16} />
              Tambah Sesi Lelang
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setActiveTab("daftar")}>
              <ListFilter size={16} />
              Daftar Sesi Lelang ({sesi.length})
            </Button>
          )
        }
      />

      {activeTab === "daftar" ? (
        <SesiView showTopbar={false} onTambah={() => setActiveTab("tambah")} />
      ) : (
        <LelangForm
          onSuccess={() => setActiveTab("daftar")}
          onCancel={() => setActiveTab("daftar")}
        />
      )}
    </>
  );
}
