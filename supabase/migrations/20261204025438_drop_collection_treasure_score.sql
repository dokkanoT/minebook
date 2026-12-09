-- collection_items のお宝度の列を削除する
-- お宝度は保存せず、表示するたびに src/features/treasure/score.ts の calcTreasure で計算すると決めた（docs/treasure-score.md）。
-- 発売からの年数で点数が変わり、レビュー・発売日の取り直しや計算式の変更もすべての本に反映したいため。
-- アプリからは一度も書き込んでいない

alter table public.collection_items
  drop column treasure_score;
