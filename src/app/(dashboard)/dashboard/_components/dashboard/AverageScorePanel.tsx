import { Panel } from "@/components/ui/Panel";
import { getSpineColor } from "../bookshelf/BookTile";
import { CARD_CLASS } from "./panelStyle";

type Row = { label: string; average: number };

type AverageScorePanelProps = {
  rows: Row[];
  /** 全体平均。お宝度が出ている本がなければ null */
  overall: number | null;
};

// 横軸はお宝度の範囲そのまま
const MIN = 0;
const MAX = 100;
// 全体平均のラベルがこの幅より端に近いときは、重なる側の目盛りを出さない
const LABEL_GAP = 15;

export function AverageScorePanel({ rows, overall }: AverageScorePanelProps) {
  if (overall === null) {
    return (
      <Panel title="カテゴリ別の平均お宝度" className={CARD_CLASS}>
        <p className="py-6 text-center text-xs text-neutral-500">
          店頭価格を入れた本がまだないため、お宝度を計算できません。
        </p>
      </Panel>
    );
  }

  const toPercent = (value: number) =>
    Math.min(100, Math.max(0, ((value - MIN) / (MAX - MIN)) * 100));
  const avgPercent = toPercent(overall);

  return (
    <Panel
      title="カテゴリ別の平均お宝度"
      description={`点の位置が平均スコア / 縦線は全体平均 ${overall.toFixed(1)}`}
      className={CARD_CLASS}
    >
      <div className="grid grid-cols-[9.5rem_1fr_3rem] gap-x-3">
        {/* カテゴリ名 */}
        <div>
          {rows.map((r) => (
            <div key={r.label} className="flex h-10 items-center text-sm font-bold">
              {r.label}
            </div>
          ))}
        </div>

        {/* ドットプロット */}
        <div className="relative">
          <div
            className="absolute inset-y-0 w-px bg-[#315944]"
            style={{ left: `${avgPercent}%` }}
            aria-hidden
          />
          {rows.map((r) => (
            <div key={r.label} className="relative h-10">
              <div className="absolute inset-x-0 top-1/2 h-px bg-[#dedbd0]" aria-hidden />
              <span
                role="img"
                aria-label={`${r.label} 平均 ${r.average.toFixed(1)}`}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ left: `${toPercent(r.average)}%`, backgroundColor: getSpineColor(r.label) }}
              />
            </div>
          ))}
        </div>

        {/* 数値 */}
        <div>
          {rows.map((r) => (
            <div
              key={r.label}
              className="flex h-10 items-center justify-end text-sm font-bold tabular-nums"
            >
              {r.average.toFixed(1)}
            </div>
          ))}
        </div>

        {/* 軸ラベル */}
        <div />
        <div className="relative mt-2 h-4 text-[11px] text-neutral-600">
          {avgPercent >= LABEL_GAP && <span className="absolute left-0">{MIN}</span>}
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${avgPercent}%` }}
          >
            平均 {Math.round(overall)}
          </span>
          {avgPercent <= 100 - LABEL_GAP && <span className="absolute right-0">{MAX}</span>}
        </div>
        <div />
      </div>
    </Panel>
  );
}
