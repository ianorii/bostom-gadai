// Halaman Form Pelaporan internal untuk mengirim pengaduan dan melampirkan file bukti.
"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import StaffShell from "@/components/StaffShell";

type TipePengajuan = "Indikasi Kecurangan" | "Proses Kerja" | "Lainnya";

const tipeOptions: TipePengajuan[] = [
  "Indikasi Kecurangan",
  "Proses Kerja",
  "Lainnya",
];

const cabangOptions = [
  "Outlet Jakarta Selatan — Kemang",
  "Outlet Bandung — Dago",
  "Outlet Surabaya — Kertajaya",
];

export default function PengaduanPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nik, setNik] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [namaCabang, setNamaCabang] = useState("");
  const [tipePengajuan, setTipePengajuan] = useState<TipePengajuan>(
    "Indikasi Kecurangan"
  );
  const [deskripsi, setDeskripsi] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length === 0) return;
    setFiles((prev) => [...prev, ...selected]);
    // Clear input value so selecting the same file again still triggers onChange.
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!nik.trim()) nextErrors.nik = "NIK wajib diisi.";
    if (!namaPelapor.trim())
      nextErrors.namaPelapor = "Nama pelapor wajib diisi.";
    if (!namaCabang) nextErrors.namaCabang = "Pilih nama cabang terlebih dahulu.";
    if (!deskripsi.trim()) nextErrors.deskripsi = "Deskripsi laporan wajib diisi.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmittedRef(null);
      return;
    }

    // Client-side reference code placeholder until connected to a reporting API.
    const code = `LAP-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setSubmittedRef(code);
  };

  const handleReset = () => {
    setNik("");
    setNamaPelapor("");
    setNamaCabang("");
    setTipePengajuan("Indikasi Kecurangan");
    setDeskripsi("");
    setFiles([]);
    setErrors({});
    setSubmittedRef(null);
  };

  return (
    <StaffShell defaultOutlet="all">
      <main className="p-4 sm:p-xl flex flex-col gap-lg w-full">
        <div>
          <h1 className="font-headline text-headline-lg text-[#1C1917]">
            Pengaduan &amp; Pelaporan
          </h1>
        </div>

        {submittedRef && (
          <div
            role="status"
            className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] px-lg py-md flex flex-wrap items-center justify-between gap-md load-reveal"
          >
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-title-md shrink-0">
                check_circle
              </span>
              <div>
                <span className="font-label text-label-lg">
                  Laporan {submittedRef} berhasil dikirim
                </span>
                <p className="font-body text-body-sm">
                  Terima kasih, laporan Anda akan segera ditinjau oleh tim
                  terkait.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-1.5 rounded-md bg-white border border-[#BBF7D0] text-[#166534] text-xs font-semibold hover:bg-[#DCFCE7] transition-colors"
            >
              Buat laporan baru
            </button>
          </div>
        )}

        {/* Form Pelaporan Card */}
        <section className="surface-card bg-white border border-[#E7E5E4] rounded-xl overflow-hidden">
          {/* Card Header */}
          <div className="bg-[#C62828] px-6 py-4 flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-white">
              Form Pelaporan
            </h2>
          </div>

          {/* Form Body */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="p-6 sm:p-8 flex flex-col gap-5"
          >
            {/* NIK */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                NIK
              </span>
              <input
                type="text"
                value={nik}
                onChange={(e) => {
                  setNik(e.target.value);
                  if (errors.nik) setErrors((prev) => ({ ...prev, nik: "" }));
                }}
                placeholder="Masukkan NIK"
                className={`w-full rounded-md border ${
                  errors.nik ? "border-[#C62828]" : "border-[#D6D3D1]"
                } bg-white px-4 py-2.5 font-mono text-mono-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              />
              {errors.nik && (
                <span className="text-xs font-medium text-[#C62828]">
                  {errors.nik}
                </span>
              )}
            </label>

            {/* Nama Pelapor */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                Nama Pelapor
              </span>
              <input
                type="text"
                value={namaPelapor}
                onChange={(e) => {
                  setNamaPelapor(e.target.value);
                  if (errors.namaPelapor) {
                    setErrors((prev) => ({ ...prev, namaPelapor: "" }));
                  }
                }}
                placeholder="Masukkan nama lengkap pelapor"
                className={`w-full rounded-md border ${
                  errors.namaPelapor ? "border-[#C62828]" : "border-[#D6D3D1]"
                } bg-white px-4 py-2.5 text-body-md text-[#1C1917] placeholder:text-[#78716C] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              />
              {errors.namaPelapor && (
                <span className="text-xs font-medium text-[#C62828]">
                  {errors.namaPelapor}
                </span>
              )}
            </label>

            {/* Nama Cabang */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                Nama Cabang
              </span>
              <select
                value={namaCabang}
                onChange={(e) => {
                  setNamaCabang(e.target.value);
                  if (errors.namaCabang) {
                    setErrors((prev) => ({ ...prev, namaCabang: "" }));
                  }
                }}
                className={`w-full rounded-md border ${
                  errors.namaCabang ? "border-[#C62828]" : "border-[#D6D3D1]"
                } bg-white px-4 py-2.5 text-body-md text-[#1C1917] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              >
                <option value="">Pilih cabang</option>
                {cabangOptions.map((cabang) => (
                  <option key={cabang} value={cabang}>
                    {cabang}
                  </option>
                ))}
              </select>
              {errors.namaCabang && (
                <span className="text-xs font-medium text-[#C62828]">
                  {errors.namaCabang}
                </span>
              )}
            </label>

            {/* Tipe Pengajuan */}
            <fieldset className="flex flex-col gap-2">
              <legend className="font-label text-label-md text-[#1C1917]">
                Tipe Pengajuan
              </legend>
              <div className="flex flex-wrap items-center gap-6 pt-1">
                {tipeOptions.map((option) => (
                  <label
                    key={option}
                    className="inline-flex items-center gap-2 text-body-md text-[#1C1917] cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="tipe-pengajuan"
                      value={option}
                      checked={tipePengajuan === option}
                      onChange={() => setTipePengajuan(option)}
                      className="w-4 h-4 accent-[#C62828] cursor-pointer"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Deskripsi */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                Deskripsi
              </span>
              <textarea
                rows={4}
                value={deskripsi}
                onChange={(e) => {
                  setDeskripsi(e.target.value);
                  if (errors.deskripsi) {
                    setErrors((prev) => ({ ...prev, deskripsi: "" }));
                  }
                }}
                placeholder="Jelaskan kronologi atau detail laporan Anda..."
                className={`w-full rounded-md border ${
                  errors.deskripsi ? "border-[#C62828]" : "border-[#D6D3D1]"
                } bg-white px-4 py-2.5 text-body-md text-[#1C1917] placeholder:text-[#78716C] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              />
              {errors.deskripsi && (
                <span className="text-xs font-medium text-[#C62828]">
                  {errors.deskripsi}
                </span>
              )}
            </label>

            {/* Masukan Bukti */}
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                Masukan Bukti
              </span>
              <div className="rounded-md border border-[#E7E5E4] bg-[#FAF9F6] overflow-hidden">
                <div className="p-4 border-b border-[#E7E5E4] bg-white">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C62828] text-white hover:bg-[#A91E1E] text-sm font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      add
                    </span>
                    <span>Pilih File</span>
                  </button>
                </div>

                <div className="px-4 py-3 min-h-[48px] flex flex-wrap items-center gap-2">
                  {files.length === 0 ? (
                    <span className="text-xs text-[#78716C]">
                      Belum ada file bukti yang dipilih.
                    </span>
                  ) : (
                    files.map((file, idx) => (
                      <span
                        key={`${file.name}-${idx}`}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-[#D6D3D1] text-xs font-medium text-[#1C1917]"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#C62828]">
                          attach_file
                        </span>
                        <span className="max-w-[220px] truncate">
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          aria-label={`Hapus ${file.name}`}
                          className="text-[#57534E] hover:text-[#C62828]"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            close
                          </span>
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Submit Actions */}
            <div className="pt-4 border-t border-[#E7E5E4] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2 rounded-md border border-[#D6D3D1] bg-white text-[#1C1917] hover:bg-[#F5F4F0] text-sm font-semibold transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                className="btn-primary-craft inline-flex items-center gap-2 px-6 py-2 rounded-md bg-[#C62828] text-white hover:bg-[#A91E1E] text-sm font-semibold"
              >
                <span>Kirim Laporan</span>
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  send
                </span>
              </button>
            </div>
          </form>
        </section>
      </main>
    </StaffShell>
  );
}
