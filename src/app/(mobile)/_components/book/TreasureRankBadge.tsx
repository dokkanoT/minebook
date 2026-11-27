'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { RANK_BADGE_BG, type BookRank } from '../../_data/bookEvaluation';

interface TreasureRankBadgeProps {
  rank: BookRank;
  score?: number;
}

/**
 * お宝ランクバッジと（算出済みの場合は）スコアを表示する
 */
export function TreasureRankBadge({ rank, score }: TreasureRankBadgeProps) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span
        className={`text-[11px] font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs ${RANK_BADGE_BG[rank]}`}
      >
        <Sparkles className="w-3 h-3" /> RANK {rank}
      </span>
      {score != null && (
        <span className="text-[11px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-lg tabular-nums">
          {score}
          <span className="text-[10px] font-normal text-gray-500">点</span>
        </span>
      )}
    </div>
  );
}
