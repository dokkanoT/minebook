// src/app/(dashboard)/_components/ranking/ScoreExplanationPanel.tsx
import { Panel } from "@/components/ui/Panel";

type Criterion = { title: string; description: string };

type ScoreExplanationPanelProps = {
  description: string;
  criteria: Criterion[];
  pendingTitle: string;
  pendingBody: string;
  footnote: string;
};

export function ScoreExplanationPanel({
  description,
  criteria,
  pendingTitle,
  pendingBody,
  footnote,
}: ScoreExplanationPanelProps) {
  return (
    <Panel
      title="お宝とは"
      description={description}
      className="!rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] min-w-0 shadow-sm"
    >
      <ul>
        {criteria.map((c) => (
          <li key={c.title} className="border-b border-[#e4ddd2] py-3 last:border-b-0">
            <p className="text-sm font-bold text-[#294a3a]">{c.title}</p>
            <p className="mt-1 text-xs text-neutral-600">{c.description}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 rounded-[5px] border border-[#e4ddd2] bg-[#f6f4ef] p-4">
        <p className="text-xs font-bold text-[#294a3a]">{pendingTitle}</p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-600">{pendingBody}</p>
      </div>

      <p className="mt-4 text-xs text-neutral-600">{footnote}</p>
    </Panel>
  );
}
