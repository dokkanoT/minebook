// src/app/(dashboard)/dashboard/page.tsx
import { Suspense } from "react";
import { getCategories } from "@/features/books/server";
import { getMyCollection } from "@/features/collection/server";
import { getSpineColor } from "./_components/bookshelf/BookTile";
import { AverageScorePanel } from "./_components/dashboard/AverageScorePanel";
import { CategoryDistributionPanel } from "./_components/dashboard/CategoryDistributionPanel";
import { MiniBarChart } from "./_components/dashboard/MiniBarChart";
import { MiniDonut } from "./_components/dashboard/MiniDonut";
import { CARD_CLASS } from "./_components/dashboard/panelStyle";
import { RecentBooksPanel } from "./_components/dashboard/RecentBooksPanel";
import { PageFooter } from "./_components/layout/PageFooter";
import { StatCard } from "@/components/common/StatCard";
import { Badge } from "@/components/ui/Badge";
import { toDashboardView } from "./_data/fromCollection";
import { PageHeader } from "./_components/layout/PageHeader";

export default function DashboardPage() {
  return (
    // 背景を画面の端まで敷く（本棚画面の BookshelfWorkspace と同じ余白と色）
    <div className="-mx-4 -my-5 bg-[#f6f4ef] px-4 py-5 sm:-mx-6 sm:-my-7 sm:px-6 sm:py-7 lg:-mx-8 lg:px-8">
      <PageHeader
        title="ダッシュボード"
        description="保存した本を整理し、次に確認したい内容へ進むための入口です。"
        meta="集計対象：保存した本"
      />

      <Suspense
        fallback={<p className="py-12 text-center text-xs text-neutral-500">読み込み中...</p>}
      >
        <MyDashboard />
      </Suspense>

      <PageFooter>
        お宝度は表示するたびに計算しています。店頭価格を入れていない本は、お宝度の集計に含めません。
      </PageFooter>
    </div>
  );
}

// ログインユーザーの保存した本の集計
async function MyDashboard() {
  const [items, categoryList] = await Promise.all([getMyCollection(), getCategories()]);
  const { stats, score, categories, categoryAverages, recentBooks } = toDashboardView(
    items,
    categoryList,
    new Date(),
  );

  return (
    <>
      <h2 className="mb-3 text-base font-bold">ユーザー統計</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          className={CARD_CLASS}
          label="登録冊数"
          value={String(stats.total)}
          unit="冊"
          badge={<Badge variant="muted">今月 +{stats.monthlyCounts.at(-1)}</Badge>}
          aside={
            <MiniBarChart
              values={stats.monthlyCounts}
              highlight="last"
              label={`直近6か月の保存冊数（古い月から）：${stats.monthlyCounts.join("、")}`}
            />
          }
          note="直近6か月の推移"
        />
        <StatCard
          className={CARD_CLASS}
          label="平均お宝度"
          value={score ? score.average.toFixed(1) : "—"}
          unit={score ? "/ 100" : undefined}
          aside={
            score && (
              <MiniBarChart
                values={score.buckets}
                label={`お宝度の分布（低いほうから20点きざみの冊数）：${score.buckets.join("、")}`}
              />
            )
          }
          note={
            score
              ? `最高 ${score.max} / 最低 ${score.min}（${score.scoredCount}冊で計算）`
              : "店頭価格を入れると計算されます"
          }
        />
        <StatCard
          className={CARD_CLASS}
          label="カテゴリ数"
          value={String(stats.categoryCount)}
          unit="種類"
          aside={
            categories.length > 0 && (
              <MiniDonut
                segments={categories.map((c) => ({ value: c.count, color: getSpineColor(c.label) }))}
                label="カテゴリの内訳"
              />
            )
          }
          note={
            stats.uncategorizedCount > 0
              ? `ほかに未分類 ${stats.uncategorizedCount}冊`
              : "カテゴリ別の内訳を下に表示"
          }
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <CategoryDistributionPanel items={categories} />
        <AverageScorePanel rows={categoryAverages} overall={score?.average ?? null} />
      </div>

      <div className="mt-4">
        <RecentBooksPanel books={recentBooks} />
      </div>
    </>
  );
}
