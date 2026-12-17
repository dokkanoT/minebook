"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, CircleUserRound, Menu, Settings, X } from "lucide-react";
import { SidebarNav } from "./SidebarNav";
import { SignOutButton } from "@/features/auth/components/SignOutButton";

export function Header({ accountMenu }: { accountMenu: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const pageTitle = pathname === "/dashboard"
    ? "ダッシュボード"
    : pathname.startsWith("/dashboard/bookshelf")
      ? "本棚"
      : pathname.startsWith("/dashboard/ranking")
        ? "ランキング"
        : pathname.startsWith("/dashboard/history")
          ? "発見履歴"
          : pathname.startsWith("/dashboard/settings")
            ? "設定"
          : null;
  const menuRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !menuRef.current) return;

      const focusable = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-20 items-center gap-3 border-b border-neutral-200 bg-white/95 px-3 backdrop-blur sm:gap-4 sm:px-5">
        <button
          ref={triggerRef}
          type="button"
          aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? "dashboard-navigation-drawer" : undefined}
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
        >
          {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>

        <div className="flex min-w-0 items-center gap-3">
          <span className="text-[22px] font-bold tracking-tight text-[#294a3a]">MineBook</span>
          {pageTitle && (
            <>
              <span className="h-5 w-px bg-[#ddd5c8]" aria-hidden />
              <span className="truncate text-lg font-medium text-neutral-600">{pageTitle}</span>
            </>
          )}
        </div>
        <div className="ml-auto shrink-0">{accountMenu}</div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="メニューを閉じる"
            onClick={closeMenu}
            className="absolute inset-0 h-full w-full cursor-default bg-neutral-950/35 backdrop-blur-[1px]"
          />
          <aside
            id="dashboard-navigation-drawer"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="メインメニュー"
            className="absolute inset-y-0 left-0 flex w-[min(19rem,88vw)] flex-col overflow-y-auto border-r border-neutral-200 bg-white shadow-2xl shadow-neutral-950/15"
          >
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-neutral-200 px-3">
              <Link href="/dashboard" onClick={closeMenu} className="inline-flex items-center gap-2 rounded-[5px] text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20">
                <BookOpen className="h-5 w-5" aria-hidden />
                <span className="text-lg font-bold tracking-tight">MineBook</span>
              </Link>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="メニューを閉じる"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[5px] text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="px-3 pt-4">
              <p className="mb-3 px-2 text-xs font-semibold tracking-wide text-neutral-500">ライブラリ管理</p>
              <SidebarNav onNavigate={closeMenu} />
            </div>
            <section className="mx-3 mt-5 border-t border-neutral-200 pt-5" aria-labelledby="menu-settings-heading">
              <h2 id="menu-settings-heading" className="mb-2 px-2 text-xs font-semibold tracking-wide text-neutral-500">設定</h2>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/dashboard/settings"
                    onClick={closeMenu}
                    aria-current={pathname === "/dashboard/settings" ? "page" : undefined}
                    className={`flex h-11 items-center gap-3 rounded-[5px] px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20 ${pathname === "/dashboard/settings" ? "bg-[#315944] font-semibold text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
                  >
                    <Settings className="h-4 w-4" aria-hidden />
                    設定
                  </Link>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}

export function AccountMenu({ userName }: { userName: string }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${userName} のアカウントメニュー`}
        aria-expanded={open}
        aria-controls={open ? "dashboard-account-menu" : undefined}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-[5px] border border-neutral-200 bg-white px-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20 sm:w-auto sm:max-w-52 sm:px-3"
      >
        <CircleUserRound className="h-5 w-5 shrink-0" aria-hidden />
        <span className="hidden max-w-40 truncate sm:inline">{userName}</span>
        <ChevronDown className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden />
      </button>

      {open && (
        <div
          id="dashboard-account-menu"
          aria-labelledby="dashboard-account-name"
          className="absolute right-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-[5px] border border-neutral-200 bg-white p-4 shadow-xl shadow-neutral-950/10"
        >
          <p id="dashboard-account-name" className="truncate text-sm font-semibold text-neutral-900">
            {userName}
          </p>
          <div className="mt-3 border-t border-neutral-200 pt-3">
            <SignOutButton />
          </div>
        </div>
      )}
    </div>
  );
}
