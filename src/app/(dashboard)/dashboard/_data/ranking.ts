// src/app/(dashboard)/dashboard/_data/ranking.ts
// ランキング画面の「お宝とは」の説明。計算は src/features/treasure/score.ts（docs/treasure-score.md）
import { RANK_THRESHOLDS } from "@/features/treasure/score";

const { S, A, B, C } = RANK_THRESHOLDS;

export const SCORE_EXPLANATION = {
  description:
    "価値のある本が、価値の割に安く売られているか（掘り出し物度）を 0〜100 点で表します。",
  criteria: [
    { title: "評価", description: "楽天ブックスのレビュー。件数が少ないうちは ★3.5 に寄せて見ます。" },
    { title: "希少性", description: "レビューの少なさ（出回っていないか）と、発売からの年数。" },
    { title: "お得さ", description: "税込の定価から、店頭価格がどれだけ安いか。定価より高い本は価値として加点します。" },
  ],
  pendingTitle: "ランクの目安",
  pendingBody: `S ${S}点以上 / A ${A}〜${S - 1} / B ${B}〜${A - 1} / C ${C}〜${B - 1} / D ${C - 1}点以下`,
  footnote: "店頭価格を入れていない本はランキングに含めません。",
};
