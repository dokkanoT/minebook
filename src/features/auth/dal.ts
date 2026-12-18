import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

// 1 リクエスト内で何度呼んでも Auth サーバーへの問い合わせは 1 回
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

// public.users.display_name を、ヘッダーと設定画面の共通の名前ソースとして使う
export const getCurrentDisplayName = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  const displayName = data?.display_name;
  return typeof displayName === "string" && displayName.trim()
    ? displayName.trim()
    : null;
});

// ログイン必須の Server Component / Server Action の先頭で呼ぶ
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
