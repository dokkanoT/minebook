// src/app/(dashboard)/dashboard/_components/layout/navItems.ts
export const NAV_ITEMS = [
  { label: "ダッシュボード", href: "/dashboard" },
  { label: "本棚", href: "/dashboard/bookshelf" },
  { label: "ランキング", href: "/dashboard/ranking" },
  { label: "発見履歴", href: "/dashboard/history" },
  { label: "設定", href: "/dashboard/settings" },
] as const;
