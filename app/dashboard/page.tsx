// Halaman dashboard operasional untuk memantau tagihan jatuh tempo, sisa hutang, dan pengingat nasabah.
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import StaffShell from "@/components/StaffShell";

type DueStatus = "overdue" | "today" | "upcoming";
type OutletCode = "jaksel" | "bandung" | "surabaya";

interface DueRow {
  outletCode: OutletCode;
  outlet: string;
  noTransaksi: string;
  customer: string;
  kontak: string;
  kategori: string;
  itemFull: string;
  sisaHutang: string;
  jatuhTempo: string;
  status: DueStatus;
  keterangan: string;
}

const baseDueRows: DueRow[] = [
  {
    outletCode: "jaksel",
    outlet: "Jakarta Selatan",
    noTransaksi: "BG-2611-0182",
    customer: "Hendro Kusuma",
    kontak: "0812-8834-1120",
    kategori: "Elektronik · Handphone",
    itemFull: "Apple iPhone 15 Pro 256GB",
    sisaHutang: "Rp 9.500.000",
    jatuhTempo: "19 Des 2026",
    status: "overdue",
    keterangan: "Lewat 2 hari",
  },
  {
    outletCode: "bandung",
    outlet: "Bandung Dago",
    noTransaksi: "BG-2611-0195",
    customer: "Rizky Ramadhan",
    kontak: "0813-4421-0092",
    kategori: "Elektronik · Laptop",
    itemFull: "ASUS ROG Zephyrus G14",
    sisaHutang: "Rp 7.800.000",
    jatuhTempo: "20 Des 2026",
    status: "overdue",
    keterangan: "Lewat 1 hari",
  },
  {
    outletCode: "bandung",
    outlet: "Bandung Dago",
    noTransaksi: "BG-2611-0214",
    customer: "Siti Rahmawati",
    kontak: "0813-2241-9087",
    kategori: "Elektronik · Laptop",
    itemFull: "Apple MacBook Air M2",
    sisaHutang: "Rp 8.200.000",
    jatuhTempo: "21 Des 2026",
    status: "today",
    keterangan: "Hari ini",
  },
  {
    outletCode: "jaksel",
    outlet: "Jakarta Selatan",
    noTransaksi: "BG-2611-0219",
    customer: "Fajar Nugroho",
    kontak: "0812-7765-3310",
    kategori: "Elektronik · Handphone",
    itemFull: "Samsung Galaxy S24 Ultra",
    sisaHutang: "Rp 9.000.000",
    jatuhTempo: "21 Des 2026",
    status: "today",
    keterangan: "Hari ini",
  },
  {
    outletCode: "surabaya",
    outlet: "Surabaya Kertajaya",
    noTransaksi: "BG-2611-0225",
    customer: "Nadia Putri",
    kontak: "0856-9120-4412",
    kategori: "Elektronik · Tablet",
    itemFull: "Apple iPad Air M1 256GB",
    sisaHutang: "Rp 4.750.000",
    jatuhTempo: "21 Des 2026",
    status: "today",
    keterangan: "Hari ini",
  },
  {
    outletCode: "jaksel",
    outlet: "Jakarta Selatan",
    noTransaksi: "BG-2611-0238",
    customer: "Bima Pratama",
    kontak: "0812-3390-1827",
    kategori: "Elektronik · Handphone",
    itemFull: "Xiaomi 14 256GB",
    sisaHutang: "Rp 5.200.000",
    jatuhTempo: "22 Des 2026",
    status: "upcoming",
    keterangan: "H-1",
  },
  {
    outletCode: "surabaya",
    outlet: "Surabaya Kertajaya",
    noTransaksi: "BG-2611-0249",
    customer: "Andi Wijaya",
    kontak: "0857-3109-4451",
    kategori: "Elektronik · Tablet",
    itemFull: "Samsung Galaxy Tab S9",
    sisaHutang: "Rp 5.400.000",
    jatuhTempo: "23 Des 2026",
    status: "upcoming",
    keterangan: "H-2",
  },
  {
    outletCode: "bandung",
    outlet: "Bandung Dago",
    noTransaksi: "BG-2611-0261",
    customer: "Tania Permata",
    kontak: "0818-0923-5521",
    kategori: "Elektronik · Laptop",
    itemFull: "Lenovo ThinkPad X1 Carbon",
    sisaHutang: "Rp 6.100.000",
    jatuhTempo: "23 Des 2026",
    status: "upcoming",
    keterangan: "H-2",
  },
  {
    outletCode: "jaksel",
    outlet: "Jakarta Selatan",
    noTransaksi: "BG-2611-0278",
    customer: "Dewi Lestari",
    kontak: "0811-9023-7741",
    kategori: "Elektronik · TV",
    itemFull: 'LG Smart TV 43" 4K',
    sisaHutang: "Rp 3.100.000",
    jatuhTempo: "24 Des 2026",
    status: "upcoming",
    keterangan: "H-3",
  },
  {
    outletCode: "surabaya",
    outlet: "Surabaya Kertajaya",
    noTransaksi: "BG-2611-0284",
    customer: "Agus Setiawan",
    kontak: "0812-5582-9014",
    kategori: "Elektronik · Handphone",
    itemFull: "Apple iPhone 14 128GB",
    sisaHutang: "Rp 6.400.000",
    jatuhTempo: "24 Des 2026",
    status: "upcoming",
    keterangan: "H-3",
  },
];

// Keep the 10 curated rows on page 1 and deterministically pad to 120 rows (12 pages x 10).
const dueRows: DueRow[] = Array.from({ length: 120 }, (_, index) => {
  if (index < baseDueRows.length) return baseDueRows[index];
  const tpl = baseDueRows[index % baseDueRows.length];
  const seq = String(285 + (index - baseDueRows.length)).padStart(4, "0");
  const phoneTail = String(1000 + ((index * 73) % 8999));
  return {
    ...tpl,
    noTransaksi: `BG-2611-${seq}`,
    kontak: `${tpl.kontak.slice(0, 10)}${phoneTail}`,
  };
});

const PAGE_SIZE = 10;
const MAX_VISIBLE_PAGES = 10;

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
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dueRows.filter((row) => {
      const matchS = statusFilter === "all" || row.status === statusFilter;
      const matchQ =
        !q ||
        `${row.outlet} ${row.noTransaksi} ${row.customer} ${row.kontak} ${row.kategori} ${row.itemFull} ${row.keterangan}`
          .toLowerCase()
          .includes(q);
      return matchS && matchQ;
    });
  }, [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredRows.slice(startIndex, startIndex + PAGE_SIZE);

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

  const handleCopy = (row: DueRow) => {
    const text = `Halo ${row.customer}, pengingat transaksi ${row.noTransaksi} (${row.itemFull}) dengan sisa hutang ${row.sisaHutang} jatuh tempo pada ${row.jatuhTempo}.`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setToastMsg(`Pesan pengingat ${row.noTransaksi} berhasil disalin.`);
    window.setTimeout(() => {
      setToastMsg((curr) =>
        curr === `Pesan pengingat ${row.noTransaksi} berhasil disalin.`
          ? null
          : curr
      );
    }, 2400);
  };

  return (
    <StaffShell defaultOutlet="all">
      <main className="p-4 sm:p-xl flex flex-col gap-xl">
        <div className="flex flex-wrap items-center justify-between gap-lg">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Dashboard Operasional
            </h1>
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
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                14
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total Rp 84.500.000
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Jatuh Tempo H-3
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                28
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total Rp 162.000.000
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Lewat Jatuh Tempo
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#C62828] tabular-nums">
                9
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                Total Rp 51.250.000
              </p>
            </div>
          </article>

          <article className="surface-card surface-card-interactive bg-white border border-[#E7E5E4] rounded-xl p-xl flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-[#57534E]">
                Total Sisa Hutang
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-[#1C1917] tabular-nums">
                Rp 1,48 M
              </p>
              <p className="font-body text-body-sm text-[#57534E] tabular-nums">
                215 Kontrak Aktif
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
                Menampilkan {filteredRows.length === 0 ? 0 : startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filteredRows.length)} dari{" "}
                {filteredRows.length} transaksi sesuai filter aktif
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
                {pageRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-sm text-[#57534E]"
                    >
                      Tidak ada transaksi yang cocok dengan pencarian atau
                      filter saat ini.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <tr
                      key={row.noTransaksi}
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
                        {row.sisaHutang}
                      </td>
                      <td className="pl-6 pr-5 py-3.5 whitespace-nowrap text-sm text-[#1C1917] tabular-nums">
                        {row.jatuhTempo}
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

          {/* Sliding circular pagination: 1..10 ... 12, shifting to 2..11 ... 12 on page 2 */}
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
        </section>
      </main>

      {/* Toast Notification */}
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
