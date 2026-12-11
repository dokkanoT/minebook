// src/app/(dashboard)/dashboard/ranking/page.tsx
import { Suspense } from "react";
import { getCategories } from "@/features/books/server";
import { getMyCollection } from "@/features/collection/server";
import { PageFooter } from "../_components/layout/PageFooter";
import { PageHeader } from "../_components/layout/PageHeader";
import { RankingTable } from "../_components/ranking/RankingTable";
import { ScoreExplanationPanel } from "../_components/ranking/ScoreExplanationPanel";
import { toRankingView } from "../_data/fromCollection";
import { SCORE_EXPLANATION } from "../_data/ranking";

export default function RankingPage() {
  return (
    <>
      <PageHeader
        title="ランキング"
        description="保存した本のお宝度を比較し、読書家にとっての価値を確認します。"
        meta="対象：店頭価格を入れて保存した本"
      />

      <div className="grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-4">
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
