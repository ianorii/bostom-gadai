// Halaman wizard 4 langkah untuk menyimpan transaksi gadai baru ke MySQL dan mencetak struk.
"use client";

import { useEffect, useState, type ReactNode } from "react";
import StaffShell from "@/components/StaffShell";

interface CategoryOption {
  id: number;
  name: string;
}

interface SavedTransaction {
  id: number;
  noTransaksi: string;
  outletName: string;
  staffName: string;
}

const stepLabels = [
  { step: 1, label: "Data nasabah" },
  { step: 2, label: "Data barang" },
  { step: 3, label: "Nilai pinjaman" },
  { step: 4, label: "Konfirmasi" },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

const parseDigits = (value: string) => Number(value.replace(/\D/g, "")) || 0;

export default function GadaiBaruPage() {
  const [step, setStep] = useState(1);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [savedTx, setSavedTx] = useState<SavedTransaction | null>(null);

  const [categories, setCategories] = useState<CategoryOption[]>([]);

  // Step 1
  const [nik, setNik] = useState("");
  const [nama, setNama] = useState("");
  const [hp, setHp] = useState("");
  const [alamat, setAlamat] = useState("");
  const [nikErr, setNikErr] = useState("");
  const [namaErr, setNamaErr] = useState("");

  // Step 2
  const [categoryId, setCategoryId] = useState("");
  const [itemType, setItemType] = useState("");
  const [brand, setBrand] = useState("");
  const [namaItem, setNamaItem] = useState("");
  const [imei, setImei] = useState("");
  const [kelengkapan, setKelengkapan] = useState("");
  const [itemErr, setItemErr] = useState("");

  // Step 3
  const [taksiranInput, setTaksiranInput] = useState("");
  const [pinjamanInput, setPinjamanInput] = useState("");
  const [biayaInput, setBiayaInput] = useState("");
  const [tempo, setTempo] = useState("");

  useEffect(() => {
    fetch("/api/master/cek-pinjaman")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { categories?: CategoryOption[] } | null) => {
        const list = data?.categories ?? [];
        setCategories(list);
        if (list[0]) setCategoryId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!previewOpen && !successOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewOpen(false);
        setSuccessOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen, successOpen]);

  const taksiranNum = parseDigits(taksiranInput);
  const pinjamanNum = parseDigits(pinjamanInput);
  const biayaNum = parseDigits(biayaInput);

  // Append T00:00:00 so date-only strings parse in local time instead of shifting under UTC.
  const formattedTempo = tempo
    ? new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(`${tempo}T00:00:00`))
    : "—";

  const handleNextStep1 = () => {
    const cleanNik = nik.trim();
    // Indonesian NIK is strictly 16 numeric digits.
    const nextNikErr = /^\d{16}$/.test(cleanNik)
      ? ""
      : "NIK harus terdiri dari 16 digit angka.";
    const nextNamaErr = nama.trim() ? "" : "Nama lengkap nasabah wajib diisi.";
    setNikErr(nextNikErr);
    setNamaErr(nextNamaErr);
    if (nextNikErr || nextNamaErr) return;
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (!namaItem.trim()) {
      setItemErr("Nama item wajib diisi sebelum melanjutkan.");
      return;
    }
    setItemErr("");
    setStep(3);
  };

  const handleReset = () => {
    setSuccessOpen(false);
    setSavedTx(null);
    setSubmitError("");
    setStep(1);
    setNik("");
    setNama("");
    setHp("");
    setAlamat("");
    setItemType("");
    setBrand("");
    setNamaItem("");
    setImei("");
    setKelengkapan("");
    setTaksiranInput("");
    setPinjamanInput("");
    setBiayaInput("");
    setTempo("");
    setNikErr("");
    setNamaErr("");
    setItemErr("");
  };

  const handlePrintReceipt = async () => {
    setSubmitError("");
    setSaving(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nik: nik.trim(),
          nama: nama.trim(),
          hp: hp.trim(),
          alamat: alamat.trim(),
          categoryId: Number(categoryId) || undefined,
          itemType: itemType.trim(),
          brand: brand.trim(),
          modelName: namaItem.trim(),
          imei: imei.trim(),
          kelengkapan: kelengkapan.trim(),
          taksiranMaks: taksiranNum,
          pinjamanPokok: pinjamanNum,
          biayaAdminJasa: biayaNum,
          tanggalJatuhTempo: tempo,
        }),
      });
      const data = (await res.json()) as {
        transaction?: SavedTransaction;
        error?: string;
      };
      if (!res.ok || !data.transaction) {
        setSubmitError(data.error ?? "Gagal menyimpan transaksi ke database.");
        return;
      }
      setSavedTx(data.transaction);
      window.print();
      setPreviewOpen(false);
      setSuccessOpen(true);
    } catch {
      setSubmitError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  const displayTxCode = savedTx?.noTransaksi ?? "DRAFT";

  return (
    <StaffShell>
      <main className="p-4 sm:p-xl flex flex-col gap-xl w-full">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Input transaksi gadai baru
          </h1>
        </div>

        {/* 4-Step Indicator */}
        <nav
          aria-label="Tahapan gadai baru"
          className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-md grid grid-cols-2 lg:grid-cols-4 gap-sm"
        >
          {stepLabels.map((item) => {
            const active = step === item.step;
            const done = step > item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setStep(item.step)}
                className={
                  active
                    ? "flex items-center gap-sm px-md py-sm rounded-lg bg-primary text-on-primary text-left transition-colors"
                    : done
                    ? "flex items-center gap-sm px-md py-sm rounded-lg bg-[#FEF3C7] text-[#1C1917] text-left transition-colors"
                    : "flex items-center gap-sm px-md py-sm rounded-lg bg-surface-container text-on-surface-variant hover:text-on-surface text-left transition-colors"
                }
              >
                <span
                  className={
                    active
                      ? "w-6 h-6 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center font-label text-label-md shrink-0"
                      : done
                      ? "w-6 h-6 rounded-full bg-[#F9B826] text-[#1C1917] flex items-center justify-center font-label text-label-md shrink-0"
                      : "w-6 h-6 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center font-label text-label-md shrink-0"
                  }
                >
                  {done ? (
                    <span className="material-symbols-outlined text-[14px]">
                      check
                    </span>
                  ) : (
                    item.step
                  )}
                </span>
                <span className="font-label text-label-lg">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl items-start">
          {/* Main Step Form Panels */}
          <div className="lg:col-span-2 flex flex-col gap-xl">
            {step === 1 && (
              <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
                <h2 className="font-headline text-headline-md text-on-surface">
                  1. Data nasabah
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      NIK (16 digit)
                    </span>
                    <input
                      type="text"
                      placeholder="Masukkan 16 digit NIK"
                      value={nik}
                      onChange={(e) => {
                        setNik(e.target.value);
                        if (nikErr) setNikErr("");
                      }}
                      className={`rounded-lg border ${
                        nikErr ? "border-status-overdue-text" : "border-outline"
                      } bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none`}
                    />
                    {nikErr && (
                      <span className="font-body text-body-sm text-status-overdue-text">
                        {nikErr}
                      </span>
                    )}
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Nama lengkap (sesuai KTP)
                    </span>
                    <input
                      type="text"
                      placeholder="Masukkan nama sesuai KTP"
                      value={nama}
                      onChange={(e) => {
                        setNama(e.target.value);
                        if (namaErr) setNamaErr("");
                      }}
                      className={`rounded-lg border ${
                        namaErr
                          ? "border-status-overdue-text"
                          : "border-outline"
                      } bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none`}
                    />
                    {namaErr && (
                      <span className="font-body text-body-sm text-status-overdue-text">
                        {namaErr}
                      </span>
                    )}
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Nomor HP / WhatsApp
                    </span>
                    <input
                      type="tel"
                      placeholder="Masukkan nomor WhatsApp"
                      value={hp}
                      onChange={(e) => setHp(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Foto KTP
                    </span>
                    <div className="flex items-center justify-between rounded-lg border border-dashed border-outline bg-surface-container-low px-md py-sm">
                      <span className="font-body text-body-sm text-on-surface-variant truncate">
                        Belum ada file dipilih
                      </span>
                      <button
                        type="button"
                        className="text-label-md font-label text-primary shrink-0 ml-2"
                      >
                        Unggah
                      </button>
                    </div>
                  </label>
                  <label className="sm:col-span-2 flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Alamat domisili
                    </span>
                    <textarea
                      rows={2}
                      placeholder="Masukkan alamat lengkap saat ini"
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                </div>
                <div className="flex justify-end pt-md border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={handleNextStep1}
                    className="btn-primary-craft px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                  >
                    Lanjut ke data barang
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
                <h2 className="font-headline text-headline-md text-on-surface">
                  2. Data barang
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Kategori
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
                      placeholder="Contoh: Smartphone"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Merk
                    </span>
                    <input
                      type="text"
                      placeholder="Masukkan merk barang"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Nama item
                    </span>
                    <input
                      type="text"
                      placeholder="Masukkan model/nama item"
                      value={namaItem}
                      onChange={(e) => {
                        setNamaItem(e.target.value);
                        if (itemErr) setItemErr("");
                      }}
                      className={`rounded-lg border ${
                        itemErr
                          ? "border-status-overdue-text"
                          : "border-outline"
                      } bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none`}
                    />
                    {itemErr && (
                      <span className="font-body text-body-sm text-status-overdue-text">
                        {itemErr}
                      </span>
                    )}
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      IMEI / serial number
                    </span>
                    <input
                      type="text"
                      placeholder="Masukkan IMEI / SN"
                      value={imei}
                      onChange={(e) => setImei(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Kelengkapan
                    </span>
                    <input
                      type="text"
                      placeholder="Contoh: Unit, Dus, Charger"
                      value={kelengkapan}
                      onChange={(e) => setKelengkapan(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                </div>
                <div className="flex justify-between pt-md border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep2}
                    className="btn-primary-craft px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                  >
                    Lanjut ke nilai pinjaman
                  </button>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
                <h2 className="font-headline text-headline-md text-on-surface">
                  3. Nilai pinjaman &amp; tenor
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Nilai taksiran maksimum (Rp)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={taksiranInput}
                      onChange={(e) => setTaksiranInput(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Jumlah pinjaman disetujui (Rp)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={pinjamanInput}
                      onChange={(e) => setPinjamanInput(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Biaya admin &amp; sewa modal (Rp)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={biayaInput}
                      onChange={(e) => setBiayaInput(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Tanggal jatuh tempo
                    </span>
                    <input
                      type="date"
                      value={tempo}
                      onChange={(e) => setTempo(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                </div>
                <div className="flex justify-between pt-md border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="btn-primary-craft px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                  >
                    Lanjut ke konfirmasi
                  </button>
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-xl flex flex-col gap-lg">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    4. Konfirmasi &amp; cetak struk
                  </h2>
                </div>
                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg flex flex-col gap-md">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Nasabah
                    </span>
                    <span className="font-label text-label-lg text-on-surface">
                      {nama || "—"} ({nik || "—"})
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Barang jaminan
                    </span>
                    <span className="font-label text-label-lg text-on-surface">
                      {`${brand} ${namaItem}`.trim() || "—"}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Pinjaman pokok
                    </span>
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {formatRupiah(pinjamanNum)}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Biaya admin &amp; jasa
                    </span>
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {formatRupiah(biayaNum)}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 pt-sm border-t border-outline-variant">
                    <span className="text-body-md text-on-surface-variant">
                      Jatuh tempo
                    </span>
                    <span className="font-label text-label-lg text-primary tabular-nums">
                      {formattedTempo}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between pt-md border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="btn-primary-craft inline-flex items-center gap-sm px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      print
                    </span>
                    <span>Cetak struk</span>
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Sticky Live Transaction Summary Sidebar */}
          <aside className="lg:sticky lg:top-24 surface-card bg-surface-container-lowest border border-outline-variant rounded-xl p-xl flex flex-col gap-lg">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-on-surface">
                Ringkasan gadai
              </h3>
              <span className="font-mono text-mono-sm text-primary">
                {displayTxCode}
              </span>
            </div>
            <div className="flex flex-col gap-sm text-body-sm">
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-label text-on-surface text-right">
                  {nama || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Barang</span>
                <span className="font-label text-on-surface text-right">
                  {`${brand} ${namaItem}`.trim() || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Taksiran</span>
                <span className="font-label text-on-surface tabular-nums">
                  {formatRupiah(taksiranNum)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Pinjaman</span>
                <span className="font-label text-primary tabular-nums">
                  {formatRupiah(pinjamanNum)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">
                  Biaya (30 hari)
                </span>
                <span className="font-label text-on-surface tabular-nums">
                  {formatRupiah(biayaNum)}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-sm border-t border-outline-variant">
                <span className="text-on-surface-variant">Jatuh tempo</span>
                <span className="font-label text-on-surface tabular-nums">
                  {formattedTempo}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="w-full inline-flex items-center justify-center gap-sm px-xl py-2 rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-title-md">
                print
              </span>
              <span>Pratinjau &amp; cetak struk</span>
            </button>
          </aside>
        </div>
      </main>

      {/* Thermal-style receipt preview modal with barcode */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="struk-title"
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E7E5E4] rounded-xl shadow-xl overflow-hidden load-reveal my-auto"
          >
            <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E7E5E4] flex items-center justify-between">
              <h3
                id="struk-title"
                className="font-title text-title-md text-[#1C1917]"
              >
                Pratinjau Struk Gadai
              </h3>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Tutup pratinjau struk"
                className="w-8 h-8 rounded-md bg-white border border-[#E7E5E4] text-[#57534E] hover:text-[#1C1917] flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>

            <div className="p-6 bg-white font-mono text-xs text-[#1C1917] flex flex-col gap-4">
              <div className="text-center flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-sm bg-[#F9B826] text-[#1C1917] flex items-center justify-center font-display font-bold text-[10px]">
                    BG
                  </span>
                  <span className="font-display font-bold text-base tracking-tight">
                    Bostom <span className="text-[#C62828]">Gadai</span>
                  </span>
                </div>
                {savedTx && (
                  <p className="text-[11px] text-[#57534E] font-body">
                    {savedTx.outletName}
                  </p>
                )}
              </div>

              <div className="border-t border-dashed border-[#D6D3D1]" />

              <div className="flex flex-col gap-1">
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">No. Transaksi</span>
                  <span className="font-semibold text-[#C62828]">
                    {displayTxCode}
                  </span>
                </div>
                {savedTx && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57534E]">Petugas</span>
                    <span>{savedTx.staffName}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-[#D6D3D1]" />

              <div className="flex flex-col gap-1">
                <span className="font-semibold uppercase text-[10px] tracking-wider text-[#57534E] mb-0.5">
                  Data Nasabah
                </span>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Nama</span>
                  <span className="text-right font-semibold">{nama || "—"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">NIK</span>
                  <span className="text-right">{nik || "—"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">No. HP</span>
                  <span className="text-right">{hp || "—"}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-[#D6D3D1]" />

              <div className="flex flex-col gap-1">
                <span className="font-semibold uppercase text-[10px] tracking-wider text-[#57534E] mb-0.5">
                  Barang Jaminan
                </span>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Merk / Tipe</span>
                  <span className="text-right">
                    {`${brand} ${itemType}`.trim() || "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Item</span>
                  <span className="text-right font-semibold">
                    {namaItem || "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">IMEI/SN</span>
                  <span className="text-right">{imei || "—"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Kelengkapan</span>
                  <span className="text-right">{kelengkapan || "—"}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-[#D6D3D1]" />

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Taksiran Maks.</span>
                  <span className="tabular-nums">
                    {formatRupiah(taksiranNum)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-sm font-bold text-[#1C1917]">
                  <span>Pinjaman Pokok</span>
                  <span className="tabular-nums text-[#C62828]">
                    {formatRupiah(pinjamanNum)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#57534E]">Biaya (30 hari)</span>
                  <span className="tabular-nums">{formatRupiah(biayaNum)}</span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-dashed border-[#D6D3D1] font-semibold">
                  <span>Jatuh Tempo</span>
                  <span className="tabular-nums">{formattedTempo}</span>
                </div>
              </div>

              {/* Inline SVG barcode for receipt preview realism */}
              <div className="pt-2 flex flex-col items-center gap-1">
                <svg
                  width="180"
                  height="36"
                  viewBox="0 0 180 36"
                  aria-label={`Barcode ${displayTxCode}`}
                  className="text-[#1C1917]"
                >
                  {[
                    2, 4, 8, 2, 12, 3, 18, 2, 22, 5, 30, 2, 35, 3, 42, 4, 49,
                    2, 54, 6, 63, 2, 68, 3, 75, 2, 80, 5, 89, 2, 94, 3, 100, 4,
                    108, 2, 113, 6, 122, 2, 128, 3, 134, 4, 142, 2, 147, 5, 155,
                    2, 160, 4, 168, 3, 174, 4,
                  ].reduce<ReactNode[]>((acc, val, idx, arr) => {
                    if (idx % 2 === 0) {
                      acc.push(
                        <rect
                          key={idx}
                          x={val}
                          y={0}
                          width={arr[idx + 1]}
                          height={36}
                          fill="currentColor"
                        />
                      );
                    }
                    return acc;
                  }, [])}
                </svg>
                <span className="text-[10px] tracking-[0.2em] text-[#57534E]">
                  {displayTxCode}
                </span>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="rounded-md bg-[#FEF2F2] text-[#991B1B] px-3 py-2 text-xs font-body font-medium"
                >
                  {submitError}
                </p>
              )}

              <p className="text-[10px] text-center text-[#57534E] font-body leading-relaxed">
                Simpan struk ini sebagai bukti sah transaksi gadai. Hubungi
                outlet sebelum tanggal jatuh tempo untuk perpanjangan atau
                pelunasan.
              </p>
            </div>

            <div className="px-5 py-3.5 bg-[#FAF9F6] border-t border-[#E7E5E4] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-md border border-[#D6D3D1] bg-white text-[#1C1917] hover:bg-[#F5F4F0] text-xs font-semibold transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handlePrintReceipt}
                className="btn-primary-craft inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#C62828] text-white hover:bg-[#A91E1E] disabled:opacity-60 text-xs font-semibold"
              >
                <span className="material-symbols-outlined text-[16px]">
                  print
                </span>
                <span>{saving ? "Menyimpan..." : "Cetak"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation popup styled like the Cek Taksiran modal after printing */}
      {successOpen && savedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gadai-sukses-title"
          onClick={() => setSuccessOpen(false)}
          className="fixed inset-0 z-50 bg-on-surface/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-lg w-full p-6 sm:p-2xl flex flex-col gap-lg load-reveal"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[24px] text-status-success-text">
                  check_circle
                </span>
                <h3
                  id="gadai-sukses-title"
                  className="font-headline text-headline-md text-on-surface"
                >
                  Pinjaman berhasil ditambahkan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSuccessOpen(false)}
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
                  Total pinjaman
                </span>
                <span className="font-headline text-headline-md text-primary tabular-nums shrink-0">
                  {formatRupiah(pinjamanNum)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant text-sm">
                <span className="text-on-surface-variant">No. transaksi</span>
                <span className="font-mono font-semibold text-on-surface">
                  {savedTx.noTransaksi}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md text-sm">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-label text-on-surface text-right">
                  {nama || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md text-sm">
                <span className="text-on-surface-variant">Jatuh tempo</span>
                <span className="font-label text-on-surface tabular-nums shrink-0">
                  {formattedTempo}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-sm bg-accent-yellow-soft rounded-lg p-md">
              <span className="material-symbols-outlined text-title-md text-on-accent-yellow shrink-0">
                info
              </span>
              <p className="font-body text-body-sm text-on-accent-yellow text-balance">
                Transaksi telah disimpan ke database dan struk gadai siap
                diserahkan kepada nasabah.
              </p>
            </div>

            <div className="flex items-center justify-end gap-md pt-xs">
              <button
                type="button"
                onClick={handleReset}
                className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
              >
                Buat transaksi baru
              </button>
              <button
                type="button"
                onClick={() => setSuccessOpen(false)}
                className="btn-primary-craft px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
