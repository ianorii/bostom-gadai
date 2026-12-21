// Halaman utama (/) menampilkan form login staf Bostom Gadai yang terhubung ke API MySQL.
"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [userError, setUserError] = useState("");
  const [passError, setPassError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    const p = password;

    // Validate required fields locally before calling the authentication endpoint.
    const nextUserErr = u ? "" : "Username staf wajib diisi.";
    const nextPassErr = p ? "" : "Password wajib diisi.";

    setUserError(nextUserErr);
    setPassError(nextPassErr);

    if (nextUserErr || nextPassErr) {
      setFormError("Lengkapi username staf dan password terlebih dahulu.");
      return;
    }

    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, password: p }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Gagal masuk. Periksa kembali akun Anda.");
        return;
      }
      router.push("/dashboard");
    } catch {
      setFormError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6] text-[#1C1917] font-body antialiased">
      <div className="w-full max-w-md surface-card bg-white border border-[#E7E5E4] rounded-xl p-8 sm:p-10 flex flex-col gap-7">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-md bg-[#F9B826] text-[#1C1917] flex items-center justify-center font-display font-bold text-sm">
              BG
            </span>
            <span className="font-display font-bold text-xl tracking-tight text-[#1C1917]">
              Bostom <span className="text-[#C62828]">Gadai</span>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-[#1C1917]">
              Masuk Staf
            </h1>
            <p className="font-body text-body-md text-[#57534E]">
              Gunakan akun operasional Bostom Gadai Anda untuk melanjutkan.
            </p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-md bg-[#FEF2F2] text-[#991B1B] px-4 py-3 flex items-start gap-2.5"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
              error
            </span>
            <span className="text-sm font-medium">{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-[#1C1917]">
              Username staf
            </span>
            <input
              type="text"
              placeholder="Masukkan username staf"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (userError) setUserError("");
              }}
              autoComplete="username"
              className={`w-full rounded-md border ${
                userError ? "border-[#991B1B]" : "border-[#D6D3D1]"
              } bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
            />
            {userError && (
              <span className="text-xs font-medium text-[#991B1B]">
                {userError}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-[#1C1917]">
              Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passError) setPassError("");
                }}
                autoComplete="current-password"
                className={`w-full rounded-md border ${
                  passError ? "border-[#991B1B]" : "border-[#D6D3D1]"
                } bg-white pl-4 pr-11 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#1C1917]"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
            {passError && (
              <span className="text-xs font-medium text-[#991B1B]">
                {passError}
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary-craft w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-[#C62828] text-white hover:bg-[#A91E1E] disabled:opacity-60 font-label text-label-lg mt-1"
          >
            <span>{submitting ? "Memproses..." : "Masuk"}</span>
            {!submitting && (
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
