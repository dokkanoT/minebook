// src/app/(dashboard)/_components/ranking/ScoreExplanationPanel.tsx
import { Panel } from "@/components/ui/Panel";

type ScoreExplanationPanelProps = {
  description: string;
  pendingTitle: string;
  pendingBody: string;
  footnote: string;
};

export function ScoreExplanationPanel({
  description,
  pendingTitle,
  pendingBody,
  footnote,
}: ScoreExplanationPanelProps) {
  return (
    <Panel
      title="お宝とは"
      description={description}
      className="!min-w-0 !rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] shadow-sm"
    >
      <div className="mt-4 rounded-[5px] border border-[#e4ddd2] bg-[#f6f4ef] p-4">
        <p className="text-xs font-bold text-[#294a3a]">{pendingTitle}</p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-600">{pendingBody}</p>
      </div>

      <p className="mt-4 text-xs text-[#684a2e]">{footnote}</p>
    </Panel>
  );
}
