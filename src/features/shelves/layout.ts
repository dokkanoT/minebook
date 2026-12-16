import { z } from "zod";

// 本棚の色・段数・仕切り・区画の決まり。
// DB の制約（supabase/migrations/*_shelf_layout.sql）と同じ値にしておくこと。
// 画面（クライアント）からも使えるよう、server-only にはしない

export const SHELF_COLORS = [
  "slate",
  "rose",
  "amber",
  "emerald",
  "sky",
  "violet",
] as const;
export type ShelfColor = (typeof SHELF_COLORS)[number];
export const DEFAULT_SHELF_COLOR: ShelfColor = "slate";

export const SHELF_MAX_ROWS = 6;
export const SHELF_MAX_DIVIDERS_PER_ROW = 4;

/** 本を置いた場所。row は何段目、compartment は段の左から何番目の区画（どちらも 0 から） */
export type ShelfCell = { row: number; compartment: number };

/** 段ごとの仕切りの位置（棚の幅に対する %）。例：[[30, 60], [], [50]] */
export type ShelfDividers = number[][];

export const shelfColorSchema = z.enum(SHELF_COLORS, "本棚の色が不正です");

export const shelfRowCountSchema = z
  .int("段数は整数で指定してください")
  .min(1, "段数は 1 以上です")
  .max(SHELF_MAX_ROWS, `段数は ${SHELF_MAX_ROWS} までです`);

// 1 段の仕切り：4 本まで、0 より大きく 100 より小さく、左から順に並ぶ
const dividerRowSchema = z
  .array(z.number().gt(0).lt(100), "仕切りの位置が不正です")
  .max(SHELF_MAX_DIVIDERS_PER_ROW, `仕切りは 1 段に ${SHELF_MAX_DIVIDERS_PER_ROW} 本までです`)
  .refine(
    (positions) => positions.every((p, i) => i === 0 || positions[i - 1] < p),
    "仕切りは左から順に並べてください",
  );

// 画面の配列は、仕切りを足していない段が抜けていること（[, , [50]]）があるので、抜けた段は仕切りなしとして扱う
export const shelfDividersSchema = z
  .array(dividerRowSchema.nullish().transform((row) => row ?? []))
  .max(SHELF_MAX_ROWS, `段数は ${SHELF_MAX_ROWS} までです`);

export const shelfCellSchema = z.object({
  row: z.int().min(0).max(SHELF_MAX_ROWS - 1),
  compartment: z.int().min(0).max(SHELF_MAX_DIVIDERS_PER_ROW),
});

/**
 * 仕切りの配列の長さを段数にそろえる。足りない段は仕切りなし、段数より後ろの段は捨てる。
 * 画面は段数を減らしても仕切りの配列を残していることがあるので、保存の前に通す
 */
export function normalizeDividers(dividers: ShelfDividers, rowCount: number): ShelfDividers {
  return Array.from({ length: rowCount }, (_, row) => dividers[row] ?? []);
}

/** その段・区画が、今の段数と仕切りの中にあるか */
export function isCellInLayout(
  cell: ShelfCell,
  rowCount: number,
  dividers: ShelfDividers,
): boolean {
  return (
    cell.row >= 0 &&
    cell.row < rowCount &&
    cell.compartment >= 0 &&
    cell.compartment <= (dividers[cell.row]?.length ?? 0)
  );
}

/**
 * DB の dividers（jsonb）を読む。段数にそろえ、形がおかしければ仕切りなしとして扱う
 */
export function parseShelfDividers(value: unknown, rowCount: number): ShelfDividers {
  const parsed = shelfDividersSchema.safeParse(value);
  return normalizeDividers(parsed.success ? parsed.data : [], rowCount);
}
