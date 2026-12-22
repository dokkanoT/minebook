"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";

import { signOut } from "../actions";

export function SignOutButton() {
  return <form action={signOutAndReload}><SubmitButton /></form>;
}

async function signOutAndReload() {
  await signOut();
  // ログアウト後は Cache Components が保持する前ユーザーの状態を破棄する。
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/login";
}

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 disabled:opacity-60 transition-colors cursor-pointer"
    >
      <LogOut className="w-4 h-4" />
      {pending ? "ログアウト中..." : "ログアウト"}
    </button>
  );
}
