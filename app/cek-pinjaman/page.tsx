// Halaman Cek Pinjaman yang memuat kategori dan checklist kondisi langsung dari database MySQL.
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import StaffShell from "@/components/StaffShell";

type TabKey = "fisik" | "layar" | "fungsi";

interface CategoryOption {
  id: number;
  name: string;
}

interface ConditionOption {
  id: number;
  label: string;
  isNormal: boolean;
  deductionAmount: number;
}

interface ConditionGroup {
  id: number;
  key: string;
  label: string;
  tab: TabKey;
  mode: "multi" | "single";
  options: ConditionOption[];
}

const tabs: { key: TabKey; label: string; icon: string }[] = [
  { key: "fisik", label: "Fisik & Body", icon: "devices" },
  { key: "layar", label: "Layar", icon: "smartphone" },
  { key: "fungsi", label: "Fungsi & Baterai", icon: "battery_charging_full" },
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

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [conditionGroups, setConditionGroups] = useState<ConditionGroup[]>([]);
  const [loadingMaster, setLoadingMaster] = useState(true);
  const [masterError, setMasterError] = useState("");

  const [categoryId, setCategoryId] = useState("");
  const [itemType, setItemType] = useState("");
  const [brand, setBrand] = useState("");
  const [modelName, setModelName] = useState("");
  const [imei, setImei] = useState("");
  const [isBatangan, setIsBatangan] = useState(false);
  const [notes, setNotes] = useState("");
  const [signalStatus, setSignalStatus] = useState("");
  const [storageCapacity, setStorageCapacity] = useState("");
  const [baseEstimate, setBaseEstimate] = useState("");

  const [selected, setSelected] = useState<Record<string, number[]>>({});

  useEffect(() => {
    let active = true;
    fetch("/api/master/cek-pinjaman")
      .then(async (res) => {
        const data = (await res.json()) as {
          categories?: CategoryOption[];
          conditionGroups?: ConditionGroup[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Gagal memuat data master.");
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        const cats = data.categories ?? [];
        const groups = data.conditionGroups ?? [];
        setCategories(cats);
        setConditionGroups(groups);
        if (cats[0]) setCategoryId(String(cats[0].id));

        const defaults: Record<string, number[]> = {};
        for (const group of groups) {
          const normal = group.options.find((opt) => opt.isNormal);
          defaults[group.key] = normal ? [normal.id] : [];
        }
        setSelected(defaults);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setMasterError(
          err instanceof Error ? err.message : "Gagal memuat data dari database."
        );
      })
      .finally(() => {
        if (active) setLoadingMaster(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const toggleChip = (group: ConditionGroup, option: ConditionOption) => {
    setSelected((prev) => {
      const current = prev[group.key] ?? [];
      if (group.mode === "single") {
        return { ...prev, [group.key]: [option.id] };
      }
      const normalIds = new Set(
        group.options.filter((o) => o.isNormal).map((o) => o.id)
      );
      if (option.isNormal) {
        return { ...prev, [group.key]: [option.id] };
      }
      // Selecting a defect clears "Normal"; removing the last defect falls back to "Normal".
      const withoutNormal = current.filter((id) => !normalIds.has(id));
      const exists = withoutNormal.includes(option.id);
      const next = exists
        ? withoutNormal.filter((id) => id !== option.id)
        : [...withoutNormal, option.id];
      const fallback = group.options.find((o) => o.isNormal);
      return {
        ...prev,
        [group.key]: next.length > 0 ? next : fallback ? [fallback.id] : [],
      };
    });
  };

  const { tabCounts, totalNonNormal, totalDeduction } = useMemo(() => {
    const counts: Record<TabKey, number> = { fisik: 0, layar: 0, fungsi: 0 };
    let deduction = 0;
    for (const group of conditionGroups) {
      const picked = new Set(selected[group.key] ?? []);
      for (const opt of group.options) {
        if (picked.has(opt.id) && !opt.isNormal) {
          counts[group.tab] += 1;
          deduction += opt.deductionAmount;
        }
      }
    }
    return {
      tabCounts: counts,
      totalNonNormal: counts.fisik + counts.layar + counts.fungsi,
      totalDeduction: deduction,
    };
  }, [conditionGroups, selected]);

  const parsedBase = Number(baseEstimate.replace(/\D/g, "")) || 0;
  const maxCeiling = Math.max(0, parsedBase - totalDeduction);
  const recommendedLoan = Math.max(0, Math.round(maxCeiling * 0.9));

  const activeGroups = conditionGroups.filter((g) => g.tab === activeTab);

  return (
    <StaffShell>
      <main className="p-4 sm:p-xl flex flex-col gap-xl w-full">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Cek Pinjaman &amp; Taksiran Barang
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-0.5">
            Lengkapi foto inspeksi, identitas perangkat, dan kondisi fisik untuk
            menghitung estimasi nilai pinjaman.
          </p>
        </div>

        {masterError && (
          <div
            role="alert"
            className="rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] px-4 py-3 text-sm font-medium"
          >
            {masterError}
          </div>
        )}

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
              </div>
              <div className="w-full h-36 rounded-lg border border-dashed border-outline bg-surface-container flex flex-col items-center justify-center gap-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-headline-lg text-primary">
                  smartphone
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Belum ada foto diunggah
                </span>
              </div>
              <button
                type="button"
                className="w-full py-1.5 px-md rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
              >
                Pilih Foto
              </button>
            </div>

            <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col gap-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-on-surface">
                  Layar Putih
                </span>
              </div>
              <div className="w-full h-36 rounded-lg border border-dashed border-outline bg-surface-container-lowest flex flex-col items-center justify-center gap-xs text-on-surface-variant">
                <span className="material-symbols-outlined text-headline-lg text-primary">
                  brightness_high
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Belum ada foto diunggah
                </span>
              </div>
              <button
                type="button"
                className="w-full py-1.5 px-md rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
              >
                Pilih Foto
              </button>
            </div>

            <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col items-center justify-center text-center gap-sm">
              <div className="p-sm bg-surface-container-lowest rounded-lg border border-outline-variant">
                <span className="material-symbols-outlined text-[64px] text-[#1C1917]">
                  qr_code_2
                </span>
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
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Tipe
                </span>
                <input
                  type="text"
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                  placeholder="Contoh: Smartphone"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Merk
                </span>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Masukkan merk barang"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Item / Model
                </span>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="Masukkan model barang"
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
                    value={imei}
                    onChange={(e) => setImei(e.target.value)}
                    placeholder="Masukkan IMEI atau serial number"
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
                  checked={isBatangan}
                  onChange={(e) => setIsBatangan(e.target.checked)}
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
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan kondisi khusus unit..."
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
                  value={signalStatus}
                  onChange={(e) => setSignalStatus(e.target.value)}
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="">-- Pilih --</option>
                  <option value="Resmi Indonesia (All Operator)">
                    Resmi Indonesia (All Operator)
                  </option>
                  <option value="WiFi Only">WiFi Only</option>
                  <option value="Terdaftar Bea Cukai">
                    Terdaftar Bea Cukai
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Kapasitas ROM
                </span>
                <select
                  value={storageCapacity}
                  onChange={(e) => setStorageCapacity(e.target.value)}
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="">-- Pilih --</option>
                  <option value="128 GB">128 GB</option>
                  <option value="256 GB">256 GB</option>
                  <option value="512 GB">512 GB</option>
                  <option value="1 TB">1 TB</option>
                </select>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-on-surface">
                  Harga pasar acuan (Rp)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={baseEstimate}
                  onChange={(e) => setBaseEstimate(e.target.value)}
                  placeholder="Masukkan harga acuan"
                  className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>

              <div className="rounded-lg bg-surface-container-low border border-outline-variant p-md flex items-center justify-between text-xs">
                <span className="text-on-surface-variant font-medium">
                  Temuan non-normal
                </span>
                <span
                  className={`font-semibold tabular-nums ${
                    totalNonNormal > 0
                      ? "text-status-today-text"
                      : "text-status-success-text"
                  }`}
                >
                  {totalNonNormal}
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

        {/* 4. Kondisi Barang (loaded from MySQL) */}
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

          {loadingMaster ? (
            <p className="text-sm text-on-surface-variant py-6">
              Memuat checklist kondisi dari database...
            </p>
          ) : activeGroups.length === 0 ? (
            <p className="text-sm text-on-surface-variant py-6">
              Belum ada data grup kondisi pada kategori ini.
            </p>
          ) : (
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
                    {group.mode === "single" ? " · Pilih 1" : ""}
                  </span>
                  <div className="flex flex-wrap gap-xs pt-1">
                    {group.options.map((opt) => {
                      const active = (selected[group.key] ?? []).includes(
                        opt.id
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleChip(group, opt)}
                          className={
                            active
                              ? "px-md py-1 rounded-md text-label-md font-label bg-primary text-on-primary transition-colors duration-state-change"
                              : "px-md py-1 rounded-md text-label-md font-label bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-outline transition-colors duration-state-change"
                          }
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-md pb-xl">
          <Link
            href="/dashboard"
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
              {totalDeduction > 0 && (
                <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant text-xs">
                  <span className="text-on-surface-variant">
                    Potongan kondisi ({totalNonNormal} temuan)
                  </span>
                  <span className="font-semibold text-status-today-text tabular-nums">
                    -{formatRupiah(totalDeduction)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-sm bg-accent-yellow-soft rounded-lg p-md">
              <span className="material-symbols-outlined text-title-md text-on-accent-yellow shrink-0">
                info
              </span>
              <p className="font-body text-body-sm text-on-accent-yellow text-balance">
                Nilai di atas merupakan estimasi awal sistem berdasarkan harga
                acuan dan potongan kondisi dari database.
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
