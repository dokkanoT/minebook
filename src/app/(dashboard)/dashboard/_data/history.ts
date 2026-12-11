// src/app/(dashboard)/dashboard/_data/history.ts
// 発見履歴は DB につないだ（_data/fromCollection.ts の toHistoryView）。
// ダッシュボードのクイックリンクの仮データだけが使っているので、ダッシュボードを DB につないだら（#35）このファイルごと消す
export const UNSAVED_SCAN_COUNT = 1;
