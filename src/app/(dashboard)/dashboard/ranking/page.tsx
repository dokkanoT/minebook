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
    <div className="relative isolate -mx-4 -my-5 min-h-[calc(100dvh-5rem)] bg-[#f6f4ef] px-4 py-5 sm:-mx-6 sm:-my-7 sm:px-6 sm:py-7 lg:-mx-8 lg:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-screen -translate-x-1/2 bg-[#f6f4ef]"
      />
      <div className="relative z-10">
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.42fr)_minmax(18rem,0.58fr)]">
          <Suspense
            fallback={
              <p className="rounded-[5px] border border-[#e4ddd2] bg-[#fffdfa] py-12 text-center text-xs text-[#294a3a] shadow-sm">
                読み込み中...
              </p>
            }
          >
            <MyRanking />
          </Suspense>
          <ScoreExplanationPanel {...SCORE_EXPLANATION} />
        </div>

        <PageFooter>お宝度は表示するたびに計算しています。レビューや計算方法が変わると、順位も変わります。</PageFooter>
      </div>
    </div>
  );
}

// ログインユーザーの保存した本を、お宝度の高い順に
async function MyRanking() {
  const [items, categories] = await Promise.all([getMyCollection(), getCategories()]);
  const { rows, scoredCount } = toRankingView(items, categories);
  return <RankingTable rows={rows} totalCount={scoredCount} />;
}
