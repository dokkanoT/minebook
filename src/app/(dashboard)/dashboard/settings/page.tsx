import { Suspense } from "react";
import { CircleUserRound } from "lucide-react";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  DisplayNameEditDialog,
  SignOutButton,
} from "@/features/auth/components/SignOutButton";
import { getCurrentDisplayName, requireUser } from "@/features/auth/dal";
import { createClient } from "@/lib/supabase/server";

type SettingsPageProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-5">
        <h2 className="text-lg font-bold text-neutral-900">設定</h2>
      </header>

      <div className="grid gap-4">
        <Suspense fallback={<SettingsLoading />}>
          <ProfileSettings searchParams={searchParams} />
        </Suspense>

        <div className="rounded-[5px] border border-neutral-200 bg-white p-5 sm:p-6">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}

async function updateDisplayName(formData: FormData) {
  "use server";

  const user = await requireUser();
  const formValue = formData.get("displayName");
  const displayName = typeof formValue === "string" ? formValue.trim() : "";

  if (!displayName || displayName.length > 30) {
    redirect("/dashboard/settings?status=invalid");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .update({ display_name: displayName })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    redirect("/dashboard/settings?status=failed");
  }

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/settings?status=updated");
}

async function ProfileSettings({ searchParams }: SettingsPageProps) {
  const { status: searchStatus } = await searchParams;
  const status = typeof searchStatus === "string" ? searchStatus : undefined;
  const displayName = await getCurrentDisplayName();

  return (
    <section
      aria-labelledby="profile-heading"
      className="rounded-[5px] border border-neutral-200 bg-white p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] bg-[#f4f1e9] text-[#315944]">
          <CircleUserRound className="h-5 w-5" aria-hidden />
        </span>
        <h3 id="profile-heading" className="text-sm font-bold text-neutral-900">
          プロフィール
        </h3>
      </div>

      <dl className="mt-5 border-t border-neutral-200 pt-4">
        <dt className="text-xs font-semibold text-neutral-600">表示名</dt>
        <dd className="mt-1 flex items-center justify-between gap-3">
          <span className="break-words text-sm text-neutral-900">
            {displayName ?? "未設定"}
          </span>
          <DisplayNameEditDialog
            currentDisplayName={displayName}
            updateDisplayName={updateDisplayName}
          />
        </dd>
      </dl>

      <div aria-live="polite">
        {status === "updated" && (
          <p role="status" className="mt-2 text-xs text-[#315944]">
            表示名を更新しました。
          </p>
        )}
        {status === "invalid" && (
          <p role="alert" className="mt-2 text-xs text-rose-700">
            表示名は1〜30文字で入力してください。
          </p>
        )}
        {status === "failed" && (
          <p role="alert" className="mt-2 text-xs text-rose-700">
            表示名を更新できませんでした。時間をおいて再度お試しください。
          </p>
        )}
      </div>
    </section>
  );
}

function SettingsLoading() {
  return (
    <div
      aria-label="設定を読み込み中"
      className="h-32 animate-pulse rounded-[5px] border border-neutral-200 bg-white"
    />
  );
}
