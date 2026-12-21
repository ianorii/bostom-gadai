// Halaman dashboard operasional yang memuat ringkasan jatuh tempo dan transaksi aktif langsung dari MySQL.
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import StaffShell from "@/components/StaffShell";

type DueStatus = "overdue" | "today" | "upcoming";

interface DueRow {
  id: number;
  outlet: string;
  noTransaksi: string;
  customer: string;
  kontak: string;
  kategori: string;
  itemFull: string;
  sisaHutang: number;
  jatuhTempo: string;
  status: DueStatus;
  keterangan: string;
}

interface DashboardSummary {
  todayCount: number;
  todayTotal: number;
  upcomingCount: number;
  upcomingTotal: number;
  overdueCount: number;
  overdueTotal: number;
  activeCount: number;
  activeTotal: number;
}

const PAGE_SIZE = 10;
const MAX_VISIBLE_PAGES = 10;

const emptySummary: DashboardSummary = {
  todayCount: 0,
  todayTotal: 0,
  upcomingCount: 0,
  upcomingTotal: 0,
  overdueCount: 0,
  overdueTotal: 0,
  activeCount: 0,
  activeTotal: 0,
};

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDateId = (isoDate: string) => {
  if (!isoDate) return "—";
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

function StatusDotBadge({ status, label }: { status: DueStatus; label: string }) {
  // Use a solid dot without a pill background to indicate urgency without visual clutter.
  const dotColor =
    status === "overdue"
      ? "bg-[#C62828]"
      : status === "today"
      ? "bg-[#F59E0B]"
      : "bg-[#0284C7]";

  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-[#1C1917]">
      <span
        aria-hidden="true"
        className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`}
      />
      <span>{label}</span>
    </span>
  );
}

export default function DashboardPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DueStatus>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
  const [rows, setRows] = useState<DueRow[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        status: statusFilter,
        page: String(currentPage),
        pageSize: String(PAGE_SIZE),
      });
      const res = await fetch(`/api/dashboard?${params.toString()}`);
      const data = (await res.json()) as {
        summary?: DashboardSummary;
        items?: DueRow[];
        total?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal memuat data dashboard.");
        setRows([]);
        setTotalRows(0);
        return;
      }
      setSummary(data.summary ?? emptySummary);
      setRows(data.items ?? []);
      setTotalRows(Number(data.total ?? 0));
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server.");
      setRows([]);
      setTotalRows(0);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, currentPage]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;

  // Slide a 10-page window starting at the active page, clamped so the last page stays visible.
  const windowStart = Math.min(
    safePage,
    Math.max(1, totalPages - MAX_VISIBLE_PAGES + 1)
  );
  const windowEnd = Math.min(totalPages, windowStart + MAX_VISIBLE_PAGES - 1);
  const visiblePageNumbers = Array.from(
    { length: Math.max(0, windowEnd - windowStart + 1) },
    (_, i) => windowStart + i
  );
  const showLastPage = windowEnd < totalPages;

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(totalPages, page)));
  };

  const logReminder = (transactionId: number, channel: "COPY_TEXT" | "WHATSAPP") => {
    fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactionId, channel }),
    }).catch(() => {});
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const handleCopy = (row: DueRow) => {
    const text = `Halo ${row.customer}, pengingat transaksi ${row.noTransaksi} (${row.itemFull}) dengan sisa hutang ${formatRupiah(row.sisaHutang)} jatuh tempo pada ${formatDateId(row.jatuhTempo)}.`;
    navigator.clipboard?.writeText(text).catch(() => {});
    logReminder(row.id, "COPY_TEXT");
    showToast(`Pesan pengingat ${row.noTransaksi} berhasil disalin.`);
  };

  const handleSendWa = (row: DueRow) => {
    const phone = row.kontak.replace(/\D/g, "").replace(/^0/, "62");
    const text = encodeURIComponent(
      `Halo ${row.customer}, pengingat transaksi ${row.noTransaksi} (${row.itemFull}) dengan sisa hutang ${formatRupiah(row.sisaHutang)} jatuh tempo pada ${formatDateId(row.jatuhTempo)}.`
    );
    logReminder(row.id, "WHATSAPP");
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank", "noopener");
  };

  return (
    <StaffShell>
      <main className="p-4 sm:p-xl flex flex-col gap-xl">
        <div className="flex flex-wrap items-center justify-between gap-lg">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Dashboard Operasional
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-0.5">
              Pantau tagihan jatuh tempo dan sisa hutang seluruh outlet hari
              ini.
            </p>
          </div>
          <Link
            href="/gadai-baru"
            className="btn-primary-craft inline-flex items-center justify-center gap-sm px-lg py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover"
          >
            <span
              className="material-symbols-outlined text-title-md"
              aria-hidden="true"
            >
              add
            </span>
            <span className="font-label text-label-lg">Gadai Baru</span>
          </Link>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] px-4 py-3 text-sm font-medium"
          >
            {errorMsg}
          </div>
        )}

        {/* 4 Summary Cards */}
        <section
          aria-label="Ringkasan jatuh tempo"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg items-stretch"
        >
          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Jatuh Tempo Hari Ini
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">
                  schedule
                </span>
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                {summary.todayCount}
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total {formatRupiah(summary.todayTotal)}
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Jatuh Tempo H-3
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#F5F4F0] text-[#1C1917] flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">
                  calendar_today
                </span>
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                {summary.upcomingCount}
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total {formatRupiah(summary.upcomingTotal)}
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Lewat Jatuh Tempo
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#FEE2E2] text-[#C62828] flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">
                  warning
                </span>
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#C62828] tabular-nums">
                {summary.overdueCount}
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total {formatRupiah(summary.overdueTotal)}
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Total Sisa Hutang
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md">
                  payments
                </span>
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                {formatRupiah(summary.activeTotal)}
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                {summary.activeCount} Kontrak Aktif
              </p>
            </div>
          </article>
        </section>

        {/* Due Transactions Table */}
        <section className="surface-card bg-white border border-[#E7E5E4] rounded-xl overflow-hidden">
          <div className="p-5 sm:p-xl border-b border-[#E7E5E4] flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
            <div>
              <h2 className="font-headline text-headline-md text-[#1C1917]">
                Transaksi Akan Jatuh Tempo
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Menampilkan {totalRows === 0 ? 0 : startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, totalRows)} dari {totalRows}{" "}
                transaksi sesuai filter aktif
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-md">
              <div className="relative w-full sm:w-auto">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-title-md text-[#57534E] absolute left-md top-1/2 -translate-y-1/2 pointer-events-none"
                >
                  search
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari transaksi, nasabah, barang..."
                  className="w-full sm:w-72 rounded-md border border-[#D6D3D1] bg-[#FAF9F6] pl-10 pr-4 py-2 text-body-md text-[#1C1917] placeholder:text-[#57534E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | DueStatus);
                  setCurrentPage(1);
                }}
                className="rounded-md border border-[#D6D3D1] bg-[#FAF9F6] px-4 py-2 text-body-md text-[#1C1917] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] focus:outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="overdue">Lewat Jatuh Tempo</option>
                <option value="today">Hari Ini</option>
                <option value="upcoming">H-3 Mendatang</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F5F4F0] border-b border-[#E7E5E4]">
                <tr>
                  <th
                    scope="col"
                    className="px-5 py-3 w-[14%] text-xs font-semibold uppercase tracking-wide text-[#57534E] whitespace-nowrap"
                  >
                    No. Transaksi
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 w-[16%] text-xs font-semibold uppercase tracking-wide text-[#57534E] whitespace-nowrap"
                  >
                    Nasabah
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 w-[22%] text-xs font-semibold uppercase tracking-wide text-[#57534E] whitespace-nowrap"
                  >
                    Barang Jaminan
                  </th>
                  <th
                    scope="col"
                    className="pl-5 pr-8 py-3 w-[14%] text-xs font-semibold uppercase tracking-wide text-[#57534E] text-right whitespace-nowrap"
                  >
                    Sisa Hutang
                  </th>
                  <th
                    scope="col"
                    className="pl-6 pr-5 py-3 w-[13%] text-xs font-semibold uppercase tracking-wide text-[#57534E] whitespace-nowrap"
                  >
                    Jatuh Tempo
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 w-[11%] text-xs font-semibold uppercase tracking-wide text-[#57534E] whitespace-nowrap"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#57534E] text-center whitespace-nowrap sticky right-0 bg-[#F5F4F0] w-[128px]"
                  >
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-sm text-[#57534E]"
                    >
                      Memuat data transaksi dari database...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-sm text-[#57534E]"
                    >
                      Belum ada transaksi yang sesuai dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-medium text-[#1C1917]">
                          {row.noTransaksi}
                        </div>
                        <div className="text-xs text-[#57534E]">
                          {row.outlet}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="text-sm font-semibold text-[#1C1917]">
                          {row.customer}
                        </div>
                        <div className="font-mono text-xs text-[#57534E]">
                          {row.kontak}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="text-sm font-medium text-[#1C1917]">
                          {row.itemFull}
                        </div>
                        <div className="text-xs text-[#57534E]">
                          {row.kategori}
                        </div>
                      </td>
                      <td className="pl-5 pr-8 py-3.5 text-right whitespace-nowrap font-semibold text-sm text-[#1C1917] tabular-nums">
                        {formatRupiah(row.sisaHutang)}
                      </td>
                      <td className="pl-6 pr-5 py-3.5 whitespace-nowrap text-sm text-[#1C1917] tabular-nums">
                        {formatDateId(row.jatuhTempo)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusDotBadge
                          status={row.status}
                          label={row.keterangan}
                        />
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap sticky right-0 bg-white w-[128px]">
                        <div className="inline-flex flex-col gap-1.5 w-[96px]">
                          <button
                            type="button"
                            onClick={() => handleCopy(row)}
                            className="w-full px-3 py-1 rounded-md border border-[#D6D3D1] text-xs font-semibold text-[#1C1917] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap"
                          >
                            Salin
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendWa(row)}
                            className="w-full px-3 py-1 rounded-md bg-[#C62828] text-white text-xs font-semibold hover:bg-[#A91E1E] transition-colors whitespace-nowrap"
                          >
                            Kirim WA
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Sliding circular pagination: 1..10 ... last */}
          {totalRows > 0 && (
            <div className="px-5 sm:px-xl py-md border-t border-[#E7E5E4] flex flex-wrap items-center justify-end gap-lg">
              <nav
                aria-label="Navigasi halaman tabel"
                className="flex flex-wrap items-center gap-1"
              >
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="w-7 h-7 rounded-full border border-[#D6D3D1] bg-white text-[#1C1917] hover:bg-[#F5F4F0] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_left
                  </span>
                </button>

                {visiblePageNumbers.map((num) => {
                  const active = num === safePage;
                  return (
                    <button
                      key={num}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => goToPage(num)}
                      className={
                        active
                          ? "w-7 h-7 rounded-full bg-[#C62828] text-white text-xs font-semibold tabular-nums transition-colors"
                          : "w-7 h-7 rounded-full border border-[#E7E5E4] bg-white hover:bg-[#F5F4F0] text-[#1C1917] text-xs font-medium tabular-nums transition-colors"
                      }
                    >
                      {num}
                    </button>
                  );
                })}

                {showLastPage && (
                  <>
                    <span
                      aria-hidden="true"
                      className="px-1 text-xs font-semibold text-[#78716C] select-none"
                    >
                      ...
                    </span>
                    <button
                      type="button"
                      aria-current={safePage === totalPages ? "page" : undefined}
                      onClick={() => goToPage(totalPages)}
                      className={
                        safePage === totalPages
                          ? "w-7 h-7 rounded-full bg-[#C62828] text-white text-xs font-semibold tabular-nums transition-colors"
                          : "w-7 h-7 rounded-full border border-[#E7E5E4] bg-white hover:bg-[#F5F4F0] text-[#1C1917] text-xs font-medium tabular-nums transition-colors"
                      }
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="w-7 h-7 rounded-full border border-[#D6D3D1] bg-white text-[#1C1917] hover:bg-[#F5F4F0] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_right
                  </span>
                </button>
              </nav>
            </div>
          )}
        </section>
      </main>

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#1C1917] text-white text-sm font-medium shadow-lg load-reveal"
        >
          <span className="material-symbols-outlined text-[18px] text-[#F9B826]">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}
    </StaffShell>
  );
}
