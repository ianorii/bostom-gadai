// Halaman wizard 4 langkah untuk menginput transaksi gadai baru dan menampilkan ringkasan langsung.
"use client";

import { useEffect, useState } from "react";
import StaffShell from "@/components/StaffShell";

const stepLabels = [
  { step: 1, label: "Data nasabah" },
  { step: 2, label: "Data barang" },
  { step: 3, label: "Nilai pinjaman" },
  { step: 4, label: "Konfirmasi" },
];

export default function GadaiBaruPage() {
  const [step, setStep] = useState(1);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  // Step 1
  const [nik, setNik] = useState("3174051208940003");
  const [nama, setNama] = useState("Budi Santoso");
  const [hp, setHp] = useState("0812-3456-7890");
  const [alamat, setAlamat] = useState(
    "Jl. Bangka Raya No. 18, Kemang, Jakarta Selatan 12730"
  );
  const [nikErr, setNikErr] = useState("");
  const [namaErr, setNamaErr] = useState("");

  // Step 2
  const [kategoriMerk, setKategoriMerk] = useState("Handphone · Apple");
  const [namaItem, setNamaItem] = useState("iPhone 15 Pro 256GB");
  const [imei, setImei] = useState("358910248819204");
  const [kelengkapan, setKelengkapan] = useState(
    "Fullset (Unit, Dus, Kabel USB-C)"
  );
  const [itemErr, setItemErr] = useState("");

  // Step 3
  const [pinjaman, setPinjaman] = useState("Rp 9.000.000");
  const [tempo, setTempo] = useState("2027-01-20");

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

  return (
    <StaffShell defaultOutlet="jaksel">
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
                      placeholder="Contoh: 0812-3456-7890"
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
                        {nama ? "ktp_nasabah.jpg" : "Belum ada file dipilih"}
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
                      Kategori &amp; merk
                    </span>
                    <input
                      type="text"
                      value={kategoriMerk}
                      onChange={(e) => setKategoriMerk(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Nama item
                    </span>
                    <input
                      type="text"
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
                      Nilai taksiran maksimum
                    </span>
                    <input
                      type="text"
                      readOnly
                      value="Rp 9.500.000"
                      className="rounded-lg border border-outline-variant bg-surface-container px-md py-sm font-mono text-mono-sm text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Jumlah pinjaman disetujui
                    </span>
                    <input
                      type="text"
                      value={pinjaman}
                      onChange={(e) => setPinjaman(e.target.value)}
                      className="rounded-lg border border-outline bg-surface-container-lowest px-md py-sm font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Biaya admin &amp; sewa modal (30 hari)
                    </span>
                    <input
                      type="text"
                      readOnly
                      value="Rp 450.000"
                      className="rounded-lg border border-outline-variant bg-surface-container px-md py-sm font-mono text-mono-sm text-on-surface"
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
                      {namaItem || "—"}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Pinjaman pokok
                    </span>
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {pinjaman || "—"}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-body-md text-on-surface-variant">
                      Biaya admin &amp; jasa
                    </span>
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      Rp 450.000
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
                GD-2612-0301
              </span>
            </div>
            <div className="flex flex-col gap-sm text-body-sm">
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Outlet</span>
                <span className="font-label text-on-surface text-right">
                  Jakarta Selatan
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-label text-on-surface text-right">
                  {nama || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Barang</span>
                <span className="font-label text-on-surface text-right">
                  {namaItem || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Taksiran</span>
                <span className="font-label text-on-surface tabular-nums">
                  Rp 9.500.000
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">Pinjaman</span>
                <span className="font-label text-primary tabular-nums">
                  {pinjaman || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-on-surface-variant">
                  Biaya (30 hari)
                </span>
                <span className="font-label text-on-surface tabular-nums">
                  Rp 450.000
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

      {/* Receipt preview modal styled to match the Cek Taksiran modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="struk-title"
          onClick={() => setPreviewOpen(false)}
          className="fixed inset-0 z-50 bg-on-surface/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-lg w-full p-6 sm:p-2xl flex flex-col gap-lg load-reveal"
          >
            <div className="flex items-center justify-between">
              <h3
                id="struk-title"
                className="font-headline text-headline-md text-on-surface"
              >
                Pratinjau struk gadai
              </h3>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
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
                  Pinjaman pokok
                </span>
                <span className="font-headline text-headline-md text-primary tabular-nums shrink-0">
                  {pinjaman || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant text-sm">
                <span className="text-on-surface-variant">No. transaksi</span>
                <span className="font-mono font-semibold text-on-surface">
                  GD-2612-0301
                </span>
              </div>
              <div className="flex items-center justify-between gap-md text-sm">
                <span className="text-on-surface-variant">Nasabah</span>
                <span className="font-label text-on-surface text-right">
                  {nama || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md text-sm">
                <span className="text-on-surface-variant">Barang jaminan</span>
                <span className="font-label text-on-surface text-right">
                  {namaItem || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md text-sm">
                <span className="text-on-surface-variant">IMEI / SN</span>
                <span className="font-mono text-on-surface text-right">
                  {imei || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-md pt-sm border-t border-outline-variant text-sm">
                <span className="text-on-surface-variant">
                  Biaya admin &amp; jasa (30 hari)
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                  Rp 450.000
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
                Simpan struk ini sebagai bukti sah transaksi gadai di Outlet
                Jakarta Selatan — Kemang.
              </p>
            </div>

            <div className="flex items-center justify-end gap-md pt-xs">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-xl py-2 rounded-md bg-surface-container-lowest text-primary border border-primary hover:bg-primary-container font-label text-label-lg transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary-craft inline-flex items-center gap-sm px-xl py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md">
                  print
                </span>
                <span>Cetak</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
