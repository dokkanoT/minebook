import { Panel } from "@/components/ui/Panel";
import { ProgressBar } from "@/components/ui/ProgressBar";

type CategoryItem = { label: string; count: number };

export function CategoryDistributionPanel({ items }: { items: CategoryItem[] }) {
  const total = items.reduce((sum, i) => sum + i.count, 0);

  if (total === 0) {
    return (
      <Panel title="カテゴリ分布">
        <p className="py-6 text-center text-xs text-neutral-500">保存した本はまだありません。</p>
      </Panel>
    );
  }

  return (
    <Panel title="カテゴリ分布" description={`保存済み${total}冊 / 1冊につき1カテゴリ`}>
      <div className="space-y-4">
        {items.map((item) => {
          const percent = (item.count / total) * 100;
          return (
            <ProgressBar
              key={item.label}
              label={item.label}
              percent={percent}
              valueLabel={`${item.count}冊 / ${percent.toFixed(1)}%`}
            />
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-3 text-sm font-bold">
        <span>合計 {total}冊</span>
        <span className="tabular-nums">100.0%</span>
      </div>
    </Panel>
  );
}
