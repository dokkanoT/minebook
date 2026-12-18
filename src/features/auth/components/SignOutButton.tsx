"use client";

import { useRef } from "react";
import { LogOut, Pencil } from "lucide-react";
import { useFormStatus } from "react-dom";

import { signOut } from "../actions";

type DisplayNameEditDialogProps = {
  currentDisplayName: string | null;
  updateDisplayName: (formData: FormData) => void | Promise<void>;
};

export function DisplayNameEditDialog({
  currentDisplayName,
  updateDisplayName,
}: DisplayNameEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="表示名を変更"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-9 items-center gap-1 rounded-[5px] border border-neutral-300 px-2.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315944]"
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden />
        変更
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="display-name-dialog-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto w-11/12 max-w-md rounded-[5px] border-0 p-0 text-neutral-900 shadow-xl backdrop:bg-black/50"
      >
        <form
          action={updateDisplayName}
          onSubmit={() => dialogRef.current?.close()}
        >
          <div className="space-y-4 p-5 sm:p-6">
            <h2
              id="display-name-dialog-title"
              className="text-base font-bold"
            >
              表示名を変更
            </h2>
            <label
              htmlFor="displayName"
              className="flex flex-col gap-2 text-xs font-semibold text-neutral-600"
            >
              表示名
              <input
                id="displayName"
                name="displayName"
                type="text"
                autoComplete="nickname"
                required
                maxLength={30}
                defaultValue={currentDisplayName ?? ""}
                className="w-full rounded-[5px] border border-neutral-300 bg-white px-3 py-2 text-sm font-normal text-neutral-900 outline-none transition focus:border-[#315944] focus:ring-2 focus:ring-[#315944]/20"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-neutral-200 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-9 rounded-[5px] border border-neutral-300 px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315944]"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="min-h-9 rounded-[5px] bg-[#315944] px-3 text-sm font-semibold text-white transition hover:bg-[#274a38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315944]"
            >
              保存
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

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
