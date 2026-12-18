// src/app/(dashboard)/layout.tsx
import { Suspense, type ReactNode } from "react";
import { CircleUserRound } from "lucide-react";
import { getCurrentDisplayName, getCurrentUser } from "@/features/auth/dal";
import { AccountMenu, Header } from "./dashboard/_components/layout/Header";

async function CurrentUserMenu() {
  const [user, displayName] = await Promise.all([
    getCurrentUser(),
    getCurrentDisplayName(),
  ]);
  const userName = displayName ?? user?.email ?? "ユーザー";

  return <AccountMenu userName={userName} />;
}

function AccountMenuFallback() {
  return (
    <div
      aria-hidden
      className="inline-flex h-11 w-11 items-center justify-center rounded-[5px] border border-neutral-200 text-neutral-400 sm:w-40"
    >
      <CircleUserRound className="h-5 w-5" />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 antialiased">
      <Header
        accountMenu={
          <Suspense fallback={<AccountMenuFallback />}>
            <CurrentUserMenu />
          </Suspense>
        }
      />
      <main className="px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="mx-auto w-full max-w-[1400px]">{children}</div>
      </main>
    </div>
  );
}
