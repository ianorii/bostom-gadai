// Halaman Form Pelaporan internal yang memuat cabang dan menyimpan laporan ke database MySQL.
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import StaffShell from "@/components/StaffShell";

type TipePengajuan = "Indikasi Kecurangan" | "Proses Kerja" | "Lainnya";

interface OutletOption {
  id: number;
  name: string;
}

const tipeOptions: TipePengajuan[] = [
  "Indikasi Kecurangan",
  "Proses Kerja",
  "Lainnya",
];

export default function PengaduanPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [outlets, setOutlets] = useState<OutletOption[]>([]);
  const [nik, setNik] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [outletId, setOutletId] = useState("");
  const [tipePengajuan, setTipePengajuan] = useState<TipePengajuan>(
    "Indikasi Kecurangan"
  );
  const [deskripsi, setDeskripsi] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/outlets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { outlets?: OutletOption[] } | null) => {
        setOutlets(data?.outlets ?? []);
      })
      .catch(() => {});
  }, []);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!nik.trim()) nextErrors.nik = "NIK wajib diisi.";
    if (!namaPelapor.trim())
      nextErrors.namaPelapor = "Nama pelapor wajib diisi.";
    if (!outletId) nextErrors.outletId = "Pilih nama cabang terlebih dahulu.";
    if (!deskripsi.trim()) nextErrors.deskripsi = "Deskripsi laporan wajib diisi.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmittedRef(null);
      return;
    }

    setSubmitError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nik: nik.trim(),
          namaPelapor: namaPelapor.trim(),
          outletId: Number(outletId),
          tipePengajuan,
          deskripsi: deskripsi.trim(),
          attachments: files.map((f) => ({
            fileName: f.name,
            mimeType: f.type,
          })),
        }),
      });
      const data = (await res.json()) as {
        reportCode?: string;
        error?: string;
      };
      if (!res.ok || !data.reportCode) {
        setSubmitError(data.error ?? "Gagal mengirim laporan ke database.");
        return;
      }
      setSubmittedRef(data.reportCode);
    } catch {
      setSubmitError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setNik("");
    setNamaPelapor("");
    setOutletId("");
    setTipePengajuan("Indikasi Kecurangan");
    setDeskripsi("");
    setFiles([]);
    setErrors({});
    setSubmitError("");
    setSubmittedRef(null);
  };

  return (
    <StaffShell>
      <main className="p-4 sm:p-xl flex flex-col gap-lg w-full">
        <div>
          <h1 className="font-headline text-headline-lg text-[#1C1917]">
            Pengaduan &amp; Pelaporan
          </h1>
          <p className="font-body text-body-md text-[#57534E] mt-0.5">
            Laporkan indikasi kecurangan, kendala proses kerja, atau masukan
            lainnya secara langsung.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] px-4 py-3 text-sm font-medium"
          >
            {submitError}
          </div>
        )}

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
                  Laporan {submittedRef} berhasil disimpan
                </span>
                <p className="font-body text-body-sm">
                  Terima kasih, laporan Anda telah tercatat di database dan akan
                  segera ditinjau.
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
          <div className="bg-[#C62828] px-6 py-4 flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-white">
              Form Pelaporan
            </h2>
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-full bg-[#F9B826] text-[#1C1917] flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">
                person
              </span>
            </span>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="p-6 sm:p-8 flex flex-col gap-5"
          >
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

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-[#1C1917]">
                Nama Cabang
              </span>
              <select
                value={outletId}
                onChange={(e) => {
                  setOutletId(e.target.value);
                  if (errors.outletId) {
                    setErrors((prev) => ({ ...prev, outletId: "" }));
                  }
                }}
                className={`w-full rounded-md border ${
                  errors.outletId ? "border-[#C62828]" : "border-[#D6D3D1]"
                } bg-white px-4 py-2.5 text-body-md text-[#1C1917] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              >
                <option value="">Pilih cabang</option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={String(outlet.id)}>
                    {outlet.name}
                  </option>
                ))}
              </select>
              {errors.outletId && (
                <span className="text-xs font-medium text-[#C62828]">
                  {errors.outletId}
                </span>
              )}
            </label>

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
                disabled={submitting}
                className="btn-primary-craft inline-flex items-center gap-2 px-6 py-2 rounded-md bg-[#C62828] text-white hover:bg-[#A91E1E] disabled:opacity-60 text-sm font-semibold"
              >
                <span>{submitting ? "Mengirim..." : "Kirim Laporan"}</span>
                {!submitting && (
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    send
                  </span>
                )}
              </button>
            </div>
          </form>
        </section>
      </main>
    </StaffShell>
  );
}
