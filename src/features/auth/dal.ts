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

// 設定画面で表示する本人の表示名
export const getCurrentDisplayName = cache(async () => {
  const user = await requireUser();
  const metadataName = user.user_metadata?.display_name;
  return typeof metadataName === "string" && metadataName.trim()
    ? metadataName.trim()
    : null;
});

// ログイン必須の Server Component / Server Action の先頭で呼ぶ
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
