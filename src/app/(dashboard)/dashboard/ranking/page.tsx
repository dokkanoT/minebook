// src/app/(dashboard)/dashboard/ranking/page.tsx
import { Suspense } from "react";
import { getCategories } from "@/features/books/server";
import { getMyCollection } from "@/features/collection/server";
import { PageFooter } from "../_components/layout/PageFooter";
import { RankingTable } from "../_components/ranking/RankingTable";
import { ScoreExplanationPanel } from "../_components/ranking/ScoreExplanationPanel";
import { toRankingView } from "../_data/fromCollection";
import { SCORE_EXPLANATION } from "../_data/ranking";

export default function RankingPage() {
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Suspense
          fallback={<p className="py-12 text-center text-xs text-neutral-500">読み込み中...</p>}
        >
          <MyRanking />
        </Suspense>
        <ScoreExplanationPanel {...SCORE_EXPLANATION} />
      </div>

      <PageFooter>お宝度は表示するたびに計算しています。レビューや計算方法が変わると、順位も変わります。</PageFooter>
    </>
  );
}

// ログインユーザーの保存した本を、お宝度の高い順に
async function MyRanking() {
  const [items, categories] = await Promise.all([getMyCollection(), getCategories()]);
  const { rows, scoredCount } = toRankingView(items, categories);
  return <RankingTable rows={rows} totalCount={scoredCount} />;
}
