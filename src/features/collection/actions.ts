"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/features/auth/dal";
import { getOrCreateBook } from "@/features/books/server";
import { COLLECTION_ITEM_NOT_FOUND } from "@/features/collection/messages";
import { createClient } from "@/lib/supabase/server";
import {
  dbFailure,
  failure,
  invalidInput,
  success,
  type ActionResult,
} from "@/lib/utils/action-result";
import { normalizeIsbn } from "@/lib/utils/isbn";
import { idSchema, optionalText, optionalYen } from "@/lib/utils/schemas";

// 追加・更新で共通の項目（すべて任意）。
// 棚への配置は並び順も必要なので、shelves の placeOnShelf / removeFromShelf で行う
const detailsSchema = z.object({
  storePrice: optionalYen,
  purchaseDate: z.iso.date("日付の形式が正しくありません").nullish(),
  notes: optionalText(1000),
  status: optionalText(20),
});

const addSchema = detailsSchema.extend({
  isbn: z.string().min(1, "ISBN を入力してください"),
});

// スキャンした本を登録する（初出の本は books にも登録される）。登録した本は未配置になる
export async function addToCollection(
  input: z.input<typeof addSchema>,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { isbn, ...details } = parsed.data;

  const isbn13 = normalizeIsbn(isbn);
  if (!isbn13) return failure("ISBN が正しくありません");

  let book;
  try {
    book = await getOrCreateBook(isbn13);
  } catch (e) {
    console.error("addToCollection: book lookup failed", e);
    return failure("書籍情報の取得に失敗しました。時間をおいて再度お試しください");
  }
  if (!book) return failure("書籍情報が見つかりませんでした");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_items")
    .insert({ user_id: user.id, isbn: book.isbn, ...toColumns(details) })
    .select("id")
    .single();
  if (error) return dbFailure(error);

  refresh();
  return success({ id: data.id });
}

const updateSchema = detailsSchema.partial().extend({ id: idSchema });

// 渡した項目だけ更新する（null を渡すとその項目を空にする）
export async function updateCollectionItem(
  input: z.input<typeof updateSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { id, ...details } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_items")
    .update(toColumns(details))
    .eq("id", id)
    .select("id");
  if (error) return dbFailure(error);
  if (data.length === 0) return failure(COLLECTION_ITEM_NOT_FOUND);

  refresh();
  return success(null);
}

const removeSchema = z.object({ id: idSchema });

export async function removeFromCollection(
  input: z.input<typeof removeSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_items")
    .delete()
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return dbFailure(error);
  if (data.length === 0) return failure(COLLECTION_ITEM_NOT_FOUND);

  refresh();
  return success(null);
}

export type CheckPurchasedResult =
  | { ok: true; purchased: boolean; scannedAt: string | null }
  | { ok: false };

// スキャンした本がすでに「購入済」で自分のコレクションにあるか調べる（二重買い防止）
export async function checkPurchasedBook(
  isbn: string,
): Promise<CheckPurchasedResult> {
  const user = await requireUser();
  if (typeof isbn !== "string") return { ok: false };

  const isbn13 = normalizeIsbn(isbn);
  if (!isbn13) return { ok: false };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collection_items")
    .select("scanned_at")
    .eq("user_id", user.id)
    .eq("isbn", isbn13)
    .eq("status", "purchased")
    .order("scanned_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("checkPurchasedBook failed", error);
    return { ok: false };
  }

  return {
    ok: true,
    purchased: data !== null,
    scannedAt: data?.scanned_at ?? null,
  };
}

// camelCase の入力を DB のカラム名に変換（undefined の項目は含めない＝更新しない）
function toColumns(details: Partial<z.output<typeof detailsSchema>>) {
  const columns = {
    store_price: details.storePrice,
    purchase_date: details.purchaseDate,
    notes: details.notes,
    status: details.status,
  };
  return Object.fromEntries(
    Object.entries(columns).filter(([, v]) => v !== undefined),
  ) as Partial<typeof columns>;
}
