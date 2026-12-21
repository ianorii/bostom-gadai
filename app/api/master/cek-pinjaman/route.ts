// Route handler untuk memuat master kategori barang, grup kondisi, dan opsi inspeksi dari MySQL.
import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
}

interface GroupRow extends RowDataPacket {
  id: number;
  tab_key: "fisik" | "layar" | "fungsi";
  group_key: string;
  label: string;
  select_mode: "single" | "multi";
  sort_order: number;
}

interface OptionRow extends RowDataPacket {
  id: number;
  group_id: number;
  label: string;
  is_normal: number;
  deduction_amount: number;
}

export async function GET() {
  try {
    // Internal SKU codes stay server-side; UI only receives display names.
    const [categories] = await pool.query<CategoryRow[]>(
      `SELECT id, name FROM item_categories ORDER BY id ASC`
    );
    const [groups] = await pool.query<GroupRow[]>(
      `SELECT id, tab_key, group_key, label, select_mode, sort_order
       FROM condition_groups
       ORDER BY sort_order ASC, id ASC`
    );
    const [options] = await pool.query<OptionRow[]>(
      `SELECT id, group_id, label, is_normal, deduction_amount
       FROM condition_options
       ORDER BY id ASC`
    );

    const optionsByGroup = new Map<number, OptionRow[]>();
    for (const opt of options) {
      const list = optionsByGroup.get(opt.group_id) ?? [];
      list.push(opt);
      optionsByGroup.set(opt.group_id, list);
    }

    const conditionGroups = groups.map((g) => ({
      id: g.id,
      tab: g.tab_key,
      key: g.group_key,
      label: g.label,
      mode: g.select_mode,
      options: (optionsByGroup.get(g.id) ?? []).map((o) => ({
        id: o.id,
        label: o.label,
        isNormal: Boolean(o.is_normal),
        deductionAmount: Number(o.deduction_amount),
      })),
    }));

    return NextResponse.json({ categories, conditionGroups });
  } catch (err) {
    console.error("Failed to fetch master data:", err);
    return NextResponse.json(
      { error: "Gagal memuat data master dari database." },
      { status: 500 }
    );
  }
}
