// Halaman Cek Pinjaman untuk inspeksi foto, input data barang, kondisi bertab, dan estimasi taksiran.
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import StaffShell from "@/components/StaffShell";

type TabKey = "fisik" | "layar" | "fungsi";

interface ConditionGroup {
  key: string;
  label: string;
  tab: TabKey;
  mode: "multi" | "single";
  options: string[];
}

const tabs: { key: TabKey; label: string; icon: string }[] = [
  { key: "fisik", label: "Fisik & Body", icon: "devices" },
  { key: "layar", label: "Layar", icon: "smartphone" },
  { key: "fungsi", label: "Fungsi & Baterai", icon: "battery_charging_full" },
];

const conditionGroups: ConditionGroup[] = [
  {
    key: "kelengkapan",
    label: "Kelengkapan",
    tab: "fisik",
    mode: "multi",
    options: ["Normal", "Dus", "Charger", "TP Charger", "Earphone"],
  },
  {
    key: "body-umum",
    label: "Body (Umum)",
    tab: "fisik",
    mode: "multi",
    options: [
      "Normal",
      "Penyok Parah",
      "Melengkung",
      "Cat Terkelupas",
      "Batre Melembung",
      "Tombol Volume Rusak",
      "Tombol Power Rusak",
    ],
  },
  {
    key: "body-gompal",
    label: "Body (Gompal) · Pilih 1",
    tab: "fisik",
    mode: "single",
    options: ["Normal", "Mulus", "Kecil", "Banyak", "Dalam"],
  },
  {
    key: "body-jamur",
    label: "Body (Jamur) · Pilih 1",
    tab: "fisik",
    mode: "single",
    options: ["Normal", "Mulus", "Sedikit", "Sedang", "Parah"],
  },
  {
    key: "body-lecet",
    label: "Body (Lecet) · Pilih 1",
    tab: "fisik",
    mode: "single",
    options: ["Normal", "Mulus", "Halus", "Sedang", "Parah"],
  },
  {
    key: "body-retak",
    label: "Body (Retak)",
    tab: "fisik",
    mode: "multi",
    options: ["Normal", "Bezzel", "Backdoor"],
  },
  {
    key: "layar-umum",
    label: "Layar (Umum)",
    tab: "layar",
    mode: "multi",
    options: [
      "Normal",
      "Retak/Garis/Tidak Respon/Tdk Ori",
      "Layar Gantian (Asli)",
      "Layar Gantian (KW/Unknown)",
      "Shadow/Pelangi Parah",
      "Renggang Sedang",
      "Renggang Parah",
    ],
  },
  {
    key: "layar-ws-bs",
    label: "Layar (WS/BS)",
    tab: "layar",
    mode: "multi",
    options: [
      "Normal",
      "BS 1 Titik",
      "BS > 1 Titik",
      "WS 1 Titik",
      "WS > 1 Titik",
    ],
  },
  {
    key: "layar-lecet",
    label: "Layar (Lecet)",
    tab: "layar",
    mode: "multi",
    options: ["Normal", "Mulus", "Halus", "Lecet-lecet", "Baret"],
  },
  {
    key: "kamera",
    label: "Kamera",
    tab: "fungsi",
    mode: "multi",
    options: [
      "Normal",
      "Retak",
      "Gantian (Asli)",
      "Gantian (KW/Unknown)",
      "Flash Off",
      "Kamera Off",
    ],
  },
  {
    key: "khusus",
    label: "Khusus",
    tab: "fungsi",
    mode: "multi",
    options: [
      "Normal",
      "Truetone Tdk Ada",
      "Face ID Off",
      "Fingerprint Off",
      "Getar Off",
      "Bypass",
      "Port Charger Rusak",
    ],
  },
  {
    key: "baterai",
    label: "Kesehatan Baterai · Pilih 1",
    tab: "fungsi",
    mode: "single",
    options: ["Normal", "BH 100", "BH 90-99", "BH 81-89", "BH < 80/Service"],
  },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function CekPinjamanPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("fisik");
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const g of conditionGroups) {
      initial[g.key] = ["Normal"];
    }
    return initial;
  });

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const toggleChip = (group: ConditionGroup, option: string) => {
    setSelected((prev) => {
      const current = prev[group.key] ?? [];
      if (group.mode === "single") {
        return { ...prev, [group.key]: [option] };
      }
      if (option === "Normal") {
        return { ...prev, [group.key]: ["Normal"] };
      }
      // Selecting a defect clears "Normal"; removing the last defect falls back to "Normal".
      const withoutNormal = current.filter((item) => item !== "Normal");
      const exists = withoutNormal.includes(option);
      const next = exists
        ? withoutNormal.filter((item) => item !== option)
        : [...withoutNormal, option];
      return { ...prev, [group.key]: next.length > 0 ? next : ["Normal"] };
    });
  };

  const tabCounts = useMemo(() => {
    const counts: Record<TabKey, number> = { fisik: 0, layar: 0, fungsi: 0 };
    for (const group of conditionGroups) {
      const nonNormal = (selected[group.key] ?? []).filter(
        (opt) => opt !== "Normal"
      ).length;
      counts[group.tab] += nonNormal;
    }
    return counts;
  }, [selected]);

  // Preliminary deduction model (Rp 250.000 per non-normal finding) with a fixed floor.
  const totalNonNormal = tabCounts.fisik + tabCounts.layar + tabCounts.fungsi;
  const maxCeiling = Math.max(4000000, 9500000 - totalNonNormal * 250000);
  const recommendedLoan = Math.max(3500000, maxCeiling - 500000);

  const activeGroups = conditionGroups.filter((g) => g.tab === activeTab);

  return (
    <StaffShell defaultOutlet="jaksel">
      <main className="p-4 sm:p-xl flex flex-col gap-xl w-full">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Cek Pinjaman &amp; Taksiran Barang
          </h1>
        </div>

        {/* 1. Foto Barang */}
        <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
          <h2 className="font-headline text-headline-md text-on-surface">
            1. Foto Barang
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
            <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col gap-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-on-surface">
                  Foto Reboot + SIM Card Cabut
                </span>
                <span className="material-symbols-outlined text-title-md text-status-success-text shrink-0">
                  check_circle
                </span>
              </div>
              <div className="w-full h-36 rounded-lg border border-outline-variant bg-surface-container flex flex-col items-center justify-center gap-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-headline-lg text-primary">
                  smartphone
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Foto terunggah
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Reboot &amp; SIM card dilepas
                </span>
              </div>
              <button
                type="button"
                className="w-full py-1.5 px-md rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
              >
                Ganti Foto
              </button>
            </div>

            <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col gap-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-on-surface">
                  Layar Putih
                </span>
                <span className="material-symbols-outlined text-title-md text-status-success-text shrink-0">
                  check_circle
                </span>
              </div>
              <div className="w-full h-36 rounded-lg border border-outline-variant bg-surface-container-lowest flex flex-col items-center justify-center gap-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-headline-lg text-primary">
                  brightness_high
                </span>
                <span className="font-label text-label-md text-on-surface">
                  Foto terunggah
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Uji layar putih bersih
                </span>
              </div>
              <button
                type="button"
                className="w-full py-1.5 px-md rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
              >
                Ganti Foto
              </button>
            </div>

            <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col items-center justify-center text-center gap-sm">
              <div className="p-sm bg-surface-container-lowest rounded-lg border border-outline-variant">
                <svg
                  width="88"
                  height="88"
                  viewBox="0 0 88 88"
                  fill="none"
                  aria-label="QR Code Layar Putih"
                >
                  <rect width="88" height="88" fill="#FFFFFF" />
                  <rect
                    x="8"
                    y="8"
                    width="24"
                    height="24"
                    stroke="#2B1B17"
                    strokeWidth="4"
                  />
                  <rect x="15" y="15" width="10" height="10" fill="#2B1B17" />
                  <rect
                    x="56"
                    y="8"
                    width="24"
                    height="24"
                    stroke="#2B1B17"
                    strokeWidth="4"
                  />
                  <rect x="63" y="15" width="10" height="10" fill="#2B1B17" />
                  <rect
                    x="8"
                    y="56"
                    width="24"
                    height="24"
                    stroke="#2B1B17"
                    strokeWidth="4"
                  />
                  <rect x="15" y="63" width="10" height="10" fill="#2B1B17" />
                  <rect x="40" y="12" width="8" height="8" fill="#2B1B17" />
                  <rect x="40" y="28" width="8" height="16" fill="#2B1B17" />
                  <rect x="12" y="40" width="16" height="8" fill="#2B1B17" />
                  <rect x="52" y="44" width="12" height="8" fill="#2B1B17" />
                  <rect x="44" y="60" width="16" height="8" fill="#2B1B17" />
                  <rect x="68" y="56" width="12" height="20" fill="#C62828" />
                </svg>
              </div>
              <span className="font-label text-label-md text-on-surface">
                QR Layar Putih HP Nasabah
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Minta nasabah scan untuk menampilkan layar putih penuh.
              </span>
            </div>
          </div>
        </section>

        {/* 2. Data Item & 3. Atribut */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl">
          <section className="lg:col-span-2 surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
            <h2 className="font-headline text-headline-md text-on-surface">
              2. Data Item
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Kategori <span className="text-[#C62828]">*</span>
                </span>
                <select
                  defaultValue="ELEKTRONIK"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  {/* Category labels intentionally omit internal SKU/key suffixes (e.g. CAT001). */}
                  <option value="">-- Pilih Kategori --</option>
                  <option value="ELEKTRONIK">ELEKTRONIK</option>
                  <option value="KENDARAAN">KENDARAAN</option>
                  <option value="EMAS/LM">EMAS/LM</option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Tipe
                </span>
                <select
                  defaultValue="Smartphone"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option>Smartphone</option>
                  <option>Feature Phone</option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Merk
                </span>
                <select
                  defaultValue="Apple"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option>Apple</option>
                  <option>Samsung</option>
                  <option>Xiaomi</option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Item / Model
                </span>
                <input
                  type="text"
                  defaultValue="iPhone 15 Pro"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <div className="sm:col-span-2 flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  IMEI / Serial Number
                </span>
                <div className="flex items-center gap-sm">
                  <input
                    type="text"
                    defaultValue="358910248819204"
                    className="flex-1 min-w-0 rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    className="inline-flex items-center gap-xs px-lg py-2 rounded-md bg-surface-container border border-outline text-on-surface hover:bg-surface-container-high font-label text-label-md shrink-0 transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      qr_code_scanner
                    </span>
                    <span>Scan</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2 flex items-center gap-sm">
                <input
                  id="batangan"
                  type="checkbox"
                  className="rounded border-outline text-primary focus:ring-primary accent-primary"
                />
                <label
                  htmlFor="batangan"
                  className="font-label text-label-lg text-on-surface"
                >
                  Batangan (Unit saja tanpa dus &amp; aksesoris)
                </label>
              </div>

              <label className="sm:col-span-2 flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Keterangan Tambahan
                </span>
                <textarea
                  rows={2}
                  placeholder="Catatan kondisi khusus, garansi resmi iBox, dll..."
                  defaultValue="Unit mulus ex iBox, True Tone & Face ID aktif normal."
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* 3. Atribut */}
          <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col justify-between gap-lg">
            <div className="flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md text-on-surface">
                3. Atribut
              </h2>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Kartu / Sinyal
                </span>
                <select
                  defaultValue="Resmi Indonesia (All Operator)"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option>Resmi Indonesia (All Operator)</option>
                  <option>WiFi Only</option>
                  <option>Terdaftar Bea Cukai</option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Kapasitas ROM
                </span>
                <select
                  defaultValue="256 GB"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option>128 GB</option>
                  <option>256 GB</option>
                  <option>512 GB</option>
                  <option>1 TB</option>
                </select>
              </label>

              <div className="rounded-lg bg-surface-container-low border border-outline-variant p-md flex items-center justify-between text-xs">
                <span className="text-on-surface-variant font-medium">
                  Temuan non-normal
                </span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                    totalNonNormal > 0
                      ? "bg-status-today-bg text-status-today-text"
                      : "bg-status-success-bg text-status-success-text"
                  }`}
                >
                  {totalNonNormal} temuan
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary-craft w-full inline-flex items-center justify-center gap-sm px-xl py-2.5 rounded-md bg-primary text-on-primary hover:bg-primary-hover"
            >
              <span
                className="material-symbols-outlined text-title-md"
                aria-hidden="true"
              >
                calculate
              </span>
              <span className="font-label text-label-lg">Cek Taksiran</span>
            </button>
          </section>
        </div>

        {/* 4. Kondisi Barang (3 Tabbed Groups) */}
        <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
          <div className="flex flex-wrap items-center justify-between gap-md">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                4. Kondisi barang
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Pilih temuan sesuai pemeriksaan fisik per kategori.
              </p>
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Kategori kondisi barang"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-surface-container border border-outline-variant"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                const count = tabCounts[tab.key];
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-surface-container-lowest text-on-surface shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                    {count > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[11px] tabular-nums">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="tabpanel"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg pt-xs"
          >
            {activeGroups.map((group) => (
              <div
                key={group.key}
                className="flex flex-col gap-xs p-4 rounded-xl bg-surface-container-low border border-outline-variant"
              >
                <span className="font-label text-label-md text-on-surface-variant">
                  {group.label}
                </span>
                <div className="flex flex-wrap gap-xs pt-1">
                  {group.options.map((opt) => {
                    const active = (selected[group.key] ?? []).includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleChip(group, opt)}
                        className={
                          active
                            ? "px-md py-1 rounded-md text-label-md font-label bg-primary text-on-primary transition-colors duration-state-change"
                            : "px-md py-1 rounded-md text-label-md font-label bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-outline transition-colors duration-state-change"
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-md pb-xl">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
          >
            Batal
          </Link>
          <Link
            href="/gadai-baru"
            className="btn-primary-craft inline-flex items-center justify-center px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
          >
            Selanjutnya
          </Link>
        </div>
      </main>

      {/* Popup Cek Taksiran */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="taksiran-title"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-on-surface/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-lg w-full p-6 sm:p-2xl flex flex-col gap-lg load-reveal"
          >
            <div className="flex items-center justify-between">
              <h3
                id="taksiran-title"
                className="font-headline text-headline-md text-on-surface"
              >
                Hasil cek taksiran
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup dialog"
                className="w-9 h-9 rounded-full bg-surface-container text-on-surface hover:bg-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">
                  close
                </span>
              </button>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between gap-md">
                <span className="font-body text-body-md text-on-surface-variant">
                  Pinjaman direkomendasikan
                </span>
                <span className="font-headline text-headline-md text-primary tabular-nums shrink-0">
                  {formatRupiah(recommendedLoan)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant">
                <span className="font-body text-body-md text-on-surface-variant">
                  Plafon maksimum
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                  {formatRupiah(maxCeiling)}
                </span>
              </div>
              {totalNonNormal > 0 && (
                <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant text-xs">
                  <span className="text-on-surface-variant">
                    Penyesuaian kondisi ({totalNonNormal} temuan non-normal)
                  </span>
                  <span className="font-semibold text-status-today-text tabular-nums">
                    -{formatRupiah(totalNonNormal * 250000)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-sm bg-accent-yellow-soft rounded-lg p-md">
              <span className="material-symbols-outlined text-title-md text-on-accent-yellow shrink-0">
                info
              </span>
              <p className="font-body text-body-sm text-on-accent-yellow text-balance">
                Nilai di atas merupakan estimasi awal sistem berdasarkan data
                item dan kondisi, bukan taksiran final.
              </p>
            </div>

            <div className="flex items-center justify-end gap-md pt-xs">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
              >
                Tutup
              </button>
              <Link
                href="/gadai-baru"
                className="btn-primary-craft px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                Lanjut gadai baru
              </Link>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
