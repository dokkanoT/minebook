import type { ShelfDividers } from "@/features/shelves/layout";
import type { ShelfBookLocation } from "./ShelfCard";

/** 区画の最小の幅（棚の幅に対する %）。これより狭くなる場所には仕切りを置けない */
export const MIN_COMPARTMENT_PERCENT = 4;

/** 棚の段数・仕切りと、本の段・区画。cells にない本は画面が自動で並べる */
export type ShelfLayoutView = {
  /** DB の版番号（saveShelfLayout の expectedVersion に使う） */
  version: number;
  rowCount: number;
  dividers: ShelfDividers;
  cells: Record<string, ShelfBookLocation>;
};

export const EMPTY_SHELF_LAYOUT: ShelfLayoutView = { version: 0, rowCount: 1, dividers: [[]], cells: {} };

// 区画が 1 つだけの棚か。どの本も同じ場所になるので、本の段・区画を保存する意味がない
const hasSingleCell = ({ rowCount, dividers }: ShelfLayoutView) =>
  rowCount === 1 && (dividers[0]?.length ?? 0) === 0;

/** 棚に置いてある本（bookIds）の場所だけを入れた、保存用の形を作る */
export function withBookCells(
  layout: ShelfLayoutView,
  bookIds: string[],
  locations: Record<string, ShelfBookLocation>,
): ShelfLayoutView {
  if (hasSingleCell(layout)) return { ...layout, cells: {} };
  return {
    ...layout,
    cells: Object.fromEntries(
      bookIds.flatMap((id) => (locations[id] ? [[id, locations[id]]] : [])),
    ),
  };
}

/** next を保存しなくてよいか（段数・仕切りと、next にある本の場所がすべて今と同じ） */
export function isLayoutSaved(current: ShelfLayoutView, next: ShelfLayoutView) {
  return (
    current.rowCount === next.rowCount &&
    next.dividers.every((positions, row) => {
      const currentPositions = current.dividers[row] ?? [];
      return (
        positions.length === currentPositions.length &&
        positions.every((position, index) => position === currentPositions[index])
      );
    }) &&
    Object.entries(next.cells).every(([id, cell]) => {
      const currentCell = current.cells[id];
      return currentCell?.row === cell.row && currentCell.compartment === cell.compartment;
    })
  );
}
