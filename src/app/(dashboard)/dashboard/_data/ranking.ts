// src/app/(dashboard)/dashboard/_data/ranking.ts
// ランキング画面の「お宝とは」の説明。計算は src/features/treasure/score.ts（docs/treasure-score.md）
import { RANK_THRESHOLDS } from "@/features/treasure/score";

const { S, A, B, C } = RANK_THRESHOLDS;

export const SCORE_EXPLANATION = {
  description: "本の魅力と店頭価格のお得さを総合的に表した目安です。",
  pendingTitle: "ランクの目安",
  pendingBody: `S ${S}点以上 / A ${A}〜${S - 1} / B ${B}〜${A - 1} / C ${C}〜${B - 1} / D ${C - 1}点以下`,
  footnote: "店頭価格を入れていない本はランキングに含めません。",
};
