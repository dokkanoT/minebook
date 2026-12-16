"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/features/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  dbFailure,
  failure,
  invalidInput,
  success,
  type ActionResult,
} from "@/lib/utils/action-result";
import { idSchema, nameSchema } from "@/lib/utils/schemas";

import {
  DEFAULT_SHELF_COLOR,
  isCellInLayout,
  normalizeDividers,
  parseShelfDividers,
  shelfCellSchema,
  shelfColorSchema,
  shelfDividersSchema,
  shelfRowCountSchema,
} from "./layout";
import { computeShelfPosition } from "./position";

const SHELF_NAME_MAX = 30;
const DUPLICATE_NAME = "同じ名前の本棚がすでにあります";

const SHELF_NOT_FOUND = "本棚が見つかりません";
const LAYOUT_CONFLICT =
  "ほかの画面で本棚が変更されていたため、最新の状態を読み込みました。もう一度操作してください";
// 1 回の保存で受け付ける本の数の上限（1 つの棚に置ける冊数の目安）
const LAYOUT_MAX_ITEMS = 1000;

const createSchema = z.object({
  name: nameSchema(SHELF_NAME_MAX),
  color: shelfColorSchema.default(DEFAULT_SHELF_COLOR),
});

export async function createShelf(
  input: z.input<typeof createSchema>,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shelves")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      color: parsed.data.color,
    })
    .select("id")
    .single();
  if (error) return dbFailure(error, { unique: DUPLICATE_NAME });

  refresh();
  return success({ id: data.id });
}

const updateSchema = z
  .object({
    id: idSchema,
    name: nameSchema(SHELF_NAME_MAX).optional(),
    color: shelfColorSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.color !== undefined, {
    message: "変更する項目を指定してください",
  });

// 本棚の名前・色を変える（指定した項目だけ）
export async function updateShelf(
  input: z.input<typeof updateSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { id, name, color } = parsed.data;

  const supabase = await createClient();
  // 他人の本棚は RLS で対象外になり、0 件更新になる
  const { data, error } = await supabase
    .from("shelves")
    .update({ name, color })
    .eq("id", id)
    .select("id");
  if (error) return dbFailure(error, { unique: DUPLICATE_NAME });
  if (data.length === 0) return failure(SHELF_NOT_FOUND);

  refresh();
  return success(null);
}

const deleteSchema = z.object({ id: idSchema });

// 本棚を削除しても中の本はコレクションに残る（未分類になる）
export async function deleteShelf(
  input: z.input<typeof deleteSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shelves")
    .delete()
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return dbFailure(error);
  if (data.length === 0) return failure(SHELF_NOT_FOUND);

  refresh();
  return success(null);
}

const placeSchema = z.object({
  itemId: idSchema,
  shelfId: idSchema,
  // この本の直前に置く。省略・null なら棚の末尾
  beforeItemId: idSchema.nullish(),
  // 置く段・区画。null なら画面が自動で並べる。
  // 省略すると、同じ棚の中での並び替えなら今の段・区画のまま、別の棚からなら null
  cell: shelfCellSchema.nullish(),
});

// 本を棚に置く。プールからの配置・棚の中での並び替え・別の棚への移動のすべてに使う
export async function placeOnShelf(
  input: z.input<typeof placeSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = placeSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { itemId, shelfId, beforeItemId, cell } = parsed.data;
  if (beforeItemId === itemId && cell === undefined) return success(null);

  const supabase = await createClient();
  const [shelfResult, itemResult] = await Promise.all([
    supabase
      .from("shelves")
      .select("row_count, dividers")
      .eq("id", shelfId)
      .maybeSingle(),
    supabase
      .from("collection_items")
      .select("shelf_id")
      .eq("id", itemId)
      .maybeSingle(),
  ]);
  if (shelfResult.error) return dbFailure(shelfResult.error);
  if (itemResult.error) return dbFailure(itemResult.error);
  const shelf = shelfResult.data;
  if (!shelf) return failure(SHELF_NOT_FOUND);
  if (!itemResult.data) return failure("本が見つかりません");

  // 段・区画は、今の棚の形の中にあるものだけ受け付ける
  if (
    cell &&
    !isCellInLayout(cell, shelf.row_count, parseShelfDividers(shelf.dividers, shelf.row_count))
  ) {
    return failure("その段・区画はありません。画面を再読み込みしてください");
  }
  // 別の棚から来た本は、前の棚の段・区画を持ち越さない
  const cellUpdate =
    cell !== undefined
      ? { shelf_row: cell?.row ?? null, shelf_compartment: cell?.compartment ?? null }
      : itemResult.data.shelf_id !== shelfId
        ? { shelf_row: null, shelf_compartment: null }
        : {};
  // 並び順は変えず、段・区画だけを変える
  if (beforeItemId === itemId) {
    const { data, error } = await supabase
      .from("collection_items")
      .update(cellUpdate)
      .eq("id", itemId)
      .eq("shelf_id", shelfId)
      .select("id");
    if (error) return dbFailure(error);
    if (data.length === 0) return failure("本がこの本棚にありません");
    const bumpError = await bumpLayoutVersion(supabase, shelfId);
    if (bumpError) return dbFailure(bumpError);
    refresh();
    return success(null);
  }

  // 同時に同じ位置へ置かれて並び順が重複した場合は、計算し直してもう一度だけ試す
  for (let attempt = 0; attempt < 2; attempt++) {
    let position;
    try {
      position = await computeShelfPosition(supabase, {
        itemId,
        shelfId,
        beforeItemId,
      });
    } catch (e) {
      return dbFailure(e as { message: string });
    }
    if (!position.ok) return failure("置く位置の本が見つかりません");

    const { data, error } = await supabase
      .from("collection_items")
      .update({
        shelf_id: shelfId,
        shelf_position: position.position,
        ...cellUpdate,
      })
      .eq("id", itemId)
      .select("id");
    if (error?.code === "23505") continue;
    if (error) return dbFailure(error);
    if (data.length === 0) return failure("本が見つかりません");
    if (cell !== undefined) {
      const bumpError = await bumpLayoutVersion(supabase, shelfId);
      if (bumpError) return dbFailure(bumpError);
    }

    refresh();
    return success(null);
  }
  return failure("ほかの操作と重なりました。もう一度お試しください");
}

const removeFromShelfSchema = z.object({ itemId: idSchema });

// 棚から外して未配置に戻す（本の登録やタグは消えない）
export async function removeFromShelf(
  input: z.input<typeof removeFromShelfSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = removeFromShelfSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  // shelf_position と段・区画は DB のトリガーで null になる
  const { data, error } = await supabase
    .from("collection_items")
    .update({ shelf_id: null })
    .eq("id", parsed.data.itemId)
    .select("id");
  if (error) return dbFailure(error);
  if (data.length === 0) return failure("本が見つかりません");

  refresh();
  return success(null);
}

const layoutSchema = z.object({
  shelfId: idSchema,
  // 画面が読み込んだときの版番号（getMyBookshelf の layoutVersion か、前回の保存の戻り値）
  expectedVersion: z.int().min(0),
  rowCount: shelfRowCountSchema,
  dividers: shelfDividersSchema,
  // 本（collection_items.id）ごとの段・区画。その棚に置いてある本のうち、ここにない本は「自動で並べる」になる
  cells: z
    .record(idSchema, shelfCellSchema)
    .refine(
      (cells) => Object.keys(cells).length <= LAYOUT_MAX_ITEMS,
      `一度に保存できるのは ${LAYOUT_MAX_ITEMS} 冊までです`,
    ),
});

/**
 * 棚の段数・仕切りと、本の段・区画をまとめて保存する。
 *
 * - 「差分」ではなく「完成形」を送る。同じ内容を何回送っても結果は同じ（通信が切れたらそのまま送り直してよい）
 * - DB の関数（save_shelf_layout）で 1 回の処理にするので、途中で失敗したら何も変わらない
 * - expectedVersion が今の版番号と違えば保存しない（ほかの画面での変更を古い状態で上書きしないため）。
 *   そのときは最新の状態を読み込み直して失敗を返す
 * - 成功したときは画面を読み込み直さない（画面はもう新しい状態を持っている）。戻り値の version を次の保存に使う
 */
export async function saveShelfLayout(
  input: z.input<typeof layoutSchema>,
): Promise<ActionResult<{ version: number }>> {
  await requireUser();
  const parsed = layoutSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { shelfId, expectedVersion, rowCount, cells } = parsed.data;
  const dividers = normalizeDividers(parsed.data.dividers, rowCount);

  const locations = Object.entries(cells).map(([itemId, cell]) => ({
    item_id: itemId,
    shelf_row: cell.row,
    shelf_compartment: cell.compartment,
  }));
  if (locations.some((l) => !isCellInLayout(
    { row: l.shelf_row, compartment: l.shelf_compartment },
    rowCount,
    dividers,
  ))) {
    return failure("本の置き場所が、棚の段・区画の外にあります");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_shelf_layout", {
    p_shelf_id: shelfId,
    p_expected_version: expectedVersion,
    p_row_count: rowCount,
    p_dividers: dividers,
    p_locations: locations,
  });
  if (error) {
    // どの失敗でも、画面を DB の状態に合わせ直す
    refresh();
    if (error.code === "MB409") return failure(LAYOUT_CONFLICT);
    if (error.code === "MB404") return failure(SHELF_NOT_FOUND);
    if (error.code === "MB422") return failure("本棚の形が正しくありません");
    return dbFailure(error);
  }
  return success({ version: data });
}

// 段・区画を placeOnShelf で変えたときも版番号を上げる。
// 古い状態の画面が saveShelfLayout で、この本の場所を上書きしないようにするため
async function bumpLayoutVersion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  shelfId: string,
) {
  const { data: shelf, error: readError } = await supabase
    .from("shelves")
    .select("layout_version")
    .eq("id", shelfId)
    .single();
  if (readError) return readError;
  const { error } = await supabase
    .from("shelves")
    .update({ layout_version: shelf.layout_version + 1 })
    .eq("id", shelfId)
    .eq("layout_version", shelf.layout_version);
  return error;
}
