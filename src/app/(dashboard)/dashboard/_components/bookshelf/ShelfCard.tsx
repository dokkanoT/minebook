// src/app/(dashboard)/_components/bookshelf/ShelfCard.tsx
import type { DragEventHandler, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { ShelfColor } from "@/features/shelves/server";
import { BookTile, getSpineWidth, type TileBook } from "./BookTile";

export type ShelfBookLocation = { row: number; compartment: number };

export function buildDefaultBookLocations(
  books: TileBook[],
  rowCount: number,
  dividerPositionsByRow: number[][],
): Record<string, ShelfBookLocation> {
  const cells: ShelfBookLocation[] = [];
  for (let row = 0; row < rowCount; row += 1) {
    const compartmentCount = (dividerPositionsByRow[row]?.length ?? 0) + 1;
    for (let compartment = 0; compartment < compartmentCount; compartment += 1) {
      cells.push({ row, compartment });
    }
  }
  if (cells.length === 0 || books.length === 0) return {};

  return Object.fromEntries(
    books.map((book, index) => [
      book.id,
      cells[Math.min(cells.length - 1, Math.floor((index * cells.length) / books.length))],
    ]),
  );
}

export function getRequiredShelfCellWidth(
  section: HTMLElement,
  additionalBookWidth = 0,
  excludedBookId?: string,
  reserveRightDivider = false,
) {
  const style = window.getComputedStyle(section);
  const books = Array.from(section.querySelectorAll<HTMLElement>("[data-book-id]"))
    .filter((book) => book.dataset.bookId !== excludedBookId);
  const bookCount = books.length + (additionalBookWidth > 0 ? 1 : 0);
  const gap = Number.parseFloat(style.columnGap) || 0;
  const borderRight = Number.parseFloat(style.borderRightWidth) || 0;
  const dividerWidth = reserveRightDivider ? Math.max(borderRight, 7) : borderRight;

  return books.reduce((total, book) => total + book.getBoundingClientRect().width, additionalBookWidth) +
    Math.max(0, bookCount - 1) * gap +
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0) +
    dividerWidth;
}

export function getRequiredShelfWidthForBooks(
  section: HTMLElement,
  books: TileBook[],
  reserveRightDivider = false,
) {
  const style = window.getComputedStyle(section);
  const gap = Number.parseFloat(style.columnGap) || 0;
  const borderRight = Number.parseFloat(style.borderRightWidth) || 0;
  const dividerWidth = reserveRightDivider ? Math.max(borderRight, 7) : borderRight;

  return books.reduce((total, book) => total + getSpineWidth(book.pageCount), 0) +
    Math.max(0, books.length - 1) * gap +
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0) +
    dividerWidth;
}

export type ShelfView = {
  id: string;
  name: string;
  books: TileBook[];
  color?: ShelfColor;
};

const SHELF_COLOR_CLASS: Record<ShelfColor, string> = {
  slate: "bg-slate-500",
  rose: "bg-rose-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
};

function formatAverageScore(books: TileBook[]) {
  const scores = books.flatMap((book) => (book.score === null ? [] : [book.score]));
  if (scores.length === 0) return "—";
  return (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1);
}

type ShelfCardProps = {
  shelf: ShelfView;
  /** ドロップ先として強調する */
  highlight?: boolean;
  tileCover?: "short" | "tall";
  /** ヘッダー右側（バッジ・ボタンなど） */
  aside?: ReactNode;
  /** 本の一覧の後ろに置く要素（ドロップ枠など） */
  children?: ReactNode;
  footer?: ReactNode;
  rowCount?: number;
  dividerPositionsByRow?: number[][];
  bookLocations?: Record<string, ShelfBookLocation>;
  activeDropTarget?: ShelfBookLocation | null;
  /** 仕切りを動かしている間、何度も呼ばれる */
  onMoveDivider?: (row: number, index: number, position: number) => void;
  /** 仕切りを動かし終わったとき（指・キーを離したとき）に呼ばれる */
  onCommitDivider?: () => void;
  onRemoveDivider?: (row: number, index: number) => void;
  onAddDivider?: (row: number) => void;
  onDragOver?: DragEventHandler<HTMLElement>;
  onDragLeave?: DragEventHandler<HTMLElement>;
  onDrop?: DragEventHandler<HTMLElement>;
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragEnd?: DragEventHandler<HTMLElement>;
  draggingBookId?: string | null;
  onBookClick?: (book: TileBook) => void;
};

export function ShelfCard({
  shelf,
  highlight = false,
  tileCover = "short",
  aside,
  children,
  footer,
  rowCount = 1,
  dividerPositionsByRow = [],
  bookLocations,
  activeDropTarget = null,
  onMoveDivider,
  onCommitDivider,
  onRemoveDivider,
  onAddDivider,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragStart,
  onDragEnd,
  draggingBookId = null,
  onBookClick,
}: ShelfCardProps) {
  const resolvedBookLocations = bookLocations ?? buildDefaultBookLocations(
    shelf.books,
    rowCount,
    dividerPositionsByRow,
  );

  const requestDividerPosition = (
    event: ReactPointerEvent<HTMLButtonElement> | ReactKeyboardEvent<HTMLButtonElement>,
    rowIndex: number,
    dividerIndex: number,
    requestedPosition: number,
  ) => {
    const row = event.currentTarget.closest<HTMLElement>("[data-shelf-row]");
    const rowWidth = row?.clientWidth ?? 0;
    const sections = Array.from(row?.querySelectorAll<HTMLElement>("[data-row-section]") ?? []);
    const positions = dividerPositionsByRow[rowIndex] ?? [];
    const previousBoundary = dividerIndex === 0 ? 0 : positions[dividerIndex - 1];
    const nextBoundary = dividerIndex === positions.length - 1 ? 100 : positions[dividerIndex + 1];
    const leftWidth = sections[dividerIndex] ? getRequiredShelfCellWidth(sections[dividerIndex]) : 0;
    const rightWidth = sections[dividerIndex + 1] ? getRequiredShelfCellWidth(sections[dividerIndex + 1]) : 0;
    const hardMin = previousBoundary + 4;
    const hardMax = nextBoundary - 4;
    const min = Math.max(
      hardMin,
      previousBoundary + (rowWidth ? (leftWidth / rowWidth) * 100 : 4),
    );
    const max = Math.min(
      hardMax,
      nextBoundary - (rowWidth ? (rightWidth / rowWidth) * 100 : 4),
    );

    // 両側があふれて幅制約が矛盾する場合も、隣の仕切りにぶつからない範囲で修正できるようにする。
    const [lower, upper] = min <= max ? [min, max] : [hardMin, hardMax];
    if (lower <= upper) {
      onMoveDivider?.(rowIndex, dividerIndex, Math.min(upper, Math.max(lower, requestedPosition)));
    }
  };

  return (
    <section
      data-shelf-id={shelf.id}
      className={`min-w-0 rounded-[5px] p-4 ${
        highlight
          ? "border-2 border-dashed border-[#315944] bg-[#f1f6f1] shadow-md"
          : "border border-[#e4ddd2] bg-[#fffdfa] shadow-sm"
      }`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-36">
          <h3 className="flex items-center gap-2 truncate text-sm font-bold tracking-tight">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-[5px] ${SHELF_COLOR_CLASS[shelf.color ?? "slate"]}`} aria-hidden />
            {shelf.name}
          </h3>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            {shelf.books.length}冊 ・ 平均お宝度 {formatAverageScore(shelf.books)}
          </p>
        </div>
        {aside}
      </header>

      <div
        data-shelf-frame
        className="relative rounded-[5px] border-[9px] border-[#9a6034] bg-[#34271e] p-2 shadow-[inset_0_0_0_2px_rgba(255,220,170,0.2),0_5px_12px_rgba(48,30,14,0.2)] sm:border-[12px] sm:p-3"
        style={{
          borderImage: "linear-gradient(135deg,#d5a36a 0%,#a76b3a 18%,#774323 43%,#c58b51 68%,#87502b 100%) 1",
          backgroundImage: "linear-gradient(90deg,rgba(255,255,255,.035),transparent 22%,rgba(0,0,0,.12) 100%), repeating-linear-gradient(0deg,#38291e 0 3px,#3e2e21 3px 6px)",
        }}
      >
        <div className="space-y-2">
          {Array.from({ length: rowCount }, (_, rowIndex) => {
            const dividerPositions = dividerPositionsByRow[rowIndex] ?? [];
            const boundaries = [0, ...dividerPositions, 100];
            const compartmentWidths = boundaries.slice(0, -1).map((start, index) => boundaries[index + 1] - start);

            return (
              <div key={rowIndex}>
                <div className="mb-1 flex items-center justify-between px-1 text-[10px] text-amber-100/75">
                  <span>{rowIndex + 1}段目</span>
                  <button
                    type="button"
                    disabled={dividerPositions.length >= 4}
                    onClick={() => onAddDivider?.(rowIndex)}
                    className="rounded-[5px] border border-[#dedbd0] bg-white px-3 py-2 font-semibold text-[#684a2e] transition-colors hover:bg-[#f6f4ef] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`${shelf.name} ${rowIndex + 1}段目に仕切りを追加`}
                  >
                    ＋仕切り
                  </button>
                </div>
                <div
                  data-shelf-row
                  data-row-index={rowIndex}
                  className="relative grid h-40 min-w-0 border-b-[8px] border-[#a66b3b] bg-[#30251d] pb-2 pt-1 shadow-[0_4px_0_#704323] sm:h-44"
                  style={{ gridTemplateColumns: compartmentWidths.map((width) => `${width}%`).join(" ") }}
                >
                  {compartmentWidths.map((_, compartmentIndex) => {
                    const rowBooks = shelf.books.filter((book) => {
                      const location = resolvedBookLocations[book.id];
                      return location?.row === rowIndex && location.compartment === compartmentIndex;
                    });
                    const isActiveDrop = activeDropTarget?.row === rowIndex && activeDropTarget.compartment === compartmentIndex;
                    return (
                      <div
                        key={compartmentIndex}
                        data-row-section
                        data-row-index={rowIndex}
                        data-section-index={compartmentIndex}
                        className={`relative z-10 box-border flex h-full min-w-0 items-end gap-1 overflow-hidden px-1 transition-colors sm:gap-1.5 sm:px-2 ${
                          compartmentIndex < compartmentWidths.length - 1
                            ? "border-r-[7px] border-[#a66b3b]"
                            : ""
                        } ${isActiveDrop ? "bg-amber-100/60 ring-2 ring-inset ring-[#bd8350]/70" : ""}`}
                      >
                        {rowBooks.map((book) => (
                          <div key={book.id} className="relative z-10 flex h-full shrink-0 items-end">
                            <BookTile
                              book={book}
                              cover={tileCover}
                              variant="spine"
                              state={draggingBookId === book.id ? "dragging" : "default"}
                              handle
                              draggable={Boolean(onDragStart)}
                              onDragStart={onDragStart}
                              onDragEnd={onDragEnd}
                              onSelect={onBookClick}
                            />
                          </div>
                        ))}
                        {dividerPositions.length === 0 && shelf.books.length === 0 && rowIndex === 0 && compartmentIndex === 0 && (
                          <p className="flex h-full w-full items-center justify-center text-xs text-amber-100/75">本をドラッグして棚に置く</p>
                        )}
                      </div>
                    );
                  })}
                  {dividerPositions.map((position, index) => (
                    <div
                      key={`${shelf.id}-divider-${rowIndex}-${index}`}
                      className="group absolute inset-y-0 z-20 -translate-x-1/2 touch-none"
                      style={{ left: `${position}%` }}
                    >
                      <button
                        type="button"
                        role="slider"
                        aria-orientation="horizontal"
                        aria-label={`${shelf.name} ${rowIndex + 1}段目の仕切り${index + 1}の位置`}
                        aria-valuemin={4}
                        aria-valuemax={96}
                        aria-valuenow={Math.round(position)}
                        title="ドラッグまたは← →キーで仕切りを移動できます"
                        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                        onPointerMove={(event) => {
                          if (event.buttons !== 1) return;
                          const row = event.currentTarget.closest<HTMLElement>("[data-shelf-row]");
                          const bounds = row?.getBoundingClientRect();
                          if (!bounds || bounds.width === 0) return;
                          requestDividerPosition(event, rowIndex, index, ((event.clientX - bounds.left) / bounds.width) * 100);
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                          event.preventDefault();
                          requestDividerPosition(event, rowIndex, index, position + (event.key === "ArrowRight" ? 2 : -2));
                        }}
                        onLostPointerCapture={() => onCommitDivider?.()}
                        onKeyUp={() => onCommitDivider?.()}
                        onBlur={() => onCommitDivider?.()}
                        className="h-full w-4 cursor-col-resize border-x border-transparent bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bd8350]"
                      />
                      <button
                        type="button"
                        data-divider-delete
                        aria-label={`${shelf.name} ${rowIndex + 1}段目の仕切り${index + 1}を削除`}
                        onClick={() => onRemoveDivider?.(rowIndex, index)}
                        className="pointer-events-none absolute -top-1 left-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px] border border-white/80 bg-[#754a2b] text-[11px] text-white opacity-0 shadow transition-opacity hover:bg-[#9b6036] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {children}
      {footer}
    </section>
  );
}
