import type { DragEventHandler, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useRef } from "react";
import type { ShelfColor } from "@/features/shelves/server";
import { BookTile, getSpineWidth, type TileBook } from "./BookTile";
import { MIN_COMPARTMENT_PERCENT } from "./shelfLayout";

const VERTICAL_WOOD_BG = "url('/images/bookshelf-wood-vertical.jpg')";
const HORIZONTAL_WOOD_BG = "url('/images/bookshelf-wood-horizontal.jpg')";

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
  const borderRight = Number.parseFloat(style.borderRightWidth) || 0;
  const dividerWidth = reserveRightDivider ? Math.max(borderRight, 7) : borderRight;
  const bookWidth = books.reduce(
    (width, book) => Math.max(width, book.getBoundingClientRect().width),
    additionalBookWidth,
  );
  return bookWidth +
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
  const borderRight = Number.parseFloat(style.borderRightWidth) || 0;
  const dividerWidth = reserveRightDivider ? Math.max(borderRight, 7) : borderRight;

  return books.reduce((width, book) => Math.max(width, getSpineWidth(book.pageCount)), 0) +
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
  const dividerDrag = useRef<{ left: number; width: number; lower: number; upper: number } | null>(null);

  const measureDivider = (
    event: ReactPointerEvent<HTMLButtonElement> | ReactKeyboardEvent<HTMLButtonElement>,
    rowIndex: number,
    dividerIndex: number,
  ) => {
    const row = event.currentTarget.closest<HTMLElement>("[data-shelf-row]");
    const rowWidth = row?.clientWidth ?? 0;
    const sections = Array.from(row?.querySelectorAll<HTMLElement>("[data-row-section]") ?? []);
    const positions = dividerPositionsByRow[rowIndex] ?? [];
    const previousBoundary = dividerIndex === 0 ? 0 : positions[dividerIndex - 1];
    const nextBoundary = dividerIndex === positions.length - 1 ? 100 : positions[dividerIndex + 1];
    const leftWidth = sections[dividerIndex] ? getRequiredShelfCellWidth(sections[dividerIndex]) : 0;
    const rightWidth = sections[dividerIndex + 1] ? getRequiredShelfCellWidth(sections[dividerIndex + 1]) : 0;
    const hardMin = previousBoundary + MIN_COMPARTMENT_PERCENT;
    const hardMax = nextBoundary - MIN_COMPARTMENT_PERCENT;
    const min = Math.max(
      hardMin,
      previousBoundary + (rowWidth ? (leftWidth / rowWidth) * 100 : MIN_COMPARTMENT_PERCENT),
    );
    const max = Math.min(
      hardMax,
      nextBoundary - (rowWidth ? (rightWidth / rowWidth) * 100 : MIN_COMPARTMENT_PERCENT),
    );

    // 両側があふれて幅制約が矛盾する場合も、隣の仕切りにぶつからない範囲で修正できるようにする。
    const [lower, upper] = min <= max ? [min, max] : [hardMin, hardMax];
    const bounds = row?.getBoundingClientRect();
    return { left: bounds?.left ?? 0, width: bounds?.width ?? 0, lower, upper };
  };

  const requestDividerPosition = (
    rowIndex: number,
    dividerIndex: number,
    requestedPosition: number,
    limits: { lower: number; upper: number },
  ) => {
    if (limits.lower <= limits.upper) {
      onMoveDivider?.(rowIndex, dividerIndex, Math.min(limits.upper, Math.max(limits.lower, requestedPosition)));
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

      <div className="rounded-lg">
      <div
        data-shelf-frame

        className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-lg shadow-[0_8px_20px_rgba(45,20,4,0.28)]"
      >
        <div
          aria-hidden="true"
          className="relative z-20 h-3 shrink-0 border-b border-[#633613]/70 shadow-[0_4px_8px_rgba(32,14,2,0.45)]"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(255,235,200,0.22), rgba(70,32,8,0.28)), ${HORIZONTAL_WOOD_BG}`,
            backgroundSize: "340px 340px",
          }}
        />
        <div className="flex min-h-0 min-w-0 flex-1">
          <div
            aria-hidden="true"
            className="relative z-20 w-3 shrink-0 border-r border-[#6b3c17]/65 shadow-[inset_-2px_0_4px_rgba(35,16,3,0.35),3px_0_8px_rgba(32,14,2,0.35)]"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
              backgroundSize: "320px 320px",
            }}
          />
          <div
            className="min-w-0 flex-1 py-2"
            style={{
              backgroundColor: "#b77f4a",
              backgroundImage: `linear-gradient(90deg, rgba(45,20,4,0.22) 0%, transparent 10%, transparent 90%, rgba(45,20,4,0.24) 100%), ${VERTICAL_WOOD_BG}`,
              backgroundSize: "100% 100%, 340px 340px",
            }}
          >
          <div className="space-y-2 px-2">
          {Array.from({ length: rowCount }, (_, rowIndex) => {
            const dividerPositions = dividerPositionsByRow[rowIndex] ?? [];
            const boundaries = [0, ...dividerPositions, 100];
            const compartmentWidths = boundaries.slice(0, -1).map((start, index) => boundaries[index + 1] - start);

            return (
              <div key={rowIndex}>
                <div className="mb-1 flex items-center justify-between px-1 text-[10px] text-amber-950">
                  <span>{rowIndex + 1}段目</span>
                  <button
                    type="button"
                    disabled={dividerPositions.length >= 4}
                    onClick={() => onAddDivider?.(rowIndex)}
                    className="rounded-[5px] border border-[#dedbd0] bg-white px-2 py-1 text-[10px] font-semibold text-[#684a2e] transition-colors hover:bg-[#f6f4ef] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`${shelf.name} ${rowIndex + 1}段目に仕切りを追加`}
                  >
                    仕切り
                  </button>
                </div>
                <div
                  data-shelf-row
                  data-row-index={rowIndex}
                  className="relative grid min-h-40 min-w-0 bg-transparent pb-6 pt-1 sm:min-h-44"
                  style={{ gridTemplateColumns: compartmentWidths.map((width) => `${width}%`).join(" ") }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-0 h-6 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
                  />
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
                        className={`relative z-10 box-border flex min-w-0 flex-wrap content-end items-end gap-[6px] px-2 transition-colors ${
                          compartmentIndex < compartmentWidths.length - 1
                            ? `border-r-[7px] border-transparent ${compartmentIndex > 0 ? "pl-3" : ""}`
                            : compartmentIndex > 0 ? "pl-3" : ""
                        } ${isActiveDrop ? "bg-amber-100/60 ring-2 ring-inset ring-[#bd8350]/70" : ""}`}
                      >
                        {rowBooks.map((book) => (
                          <div key={book.id} data-drop-book-id={book.id} className="group/book relative z-10 flex h-32 shrink-0 items-end sm:h-36">
                            <span aria-hidden className="pointer-events-none absolute -bottom-1 -left-1 right-[-5px] h-2 rounded-[50%] bg-black/65 blur-[2px] transition-all duration-200 group-hover/book:translate-x-1 group-hover/book:opacity-50" />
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
                          <p className="flex h-full w-full items-center justify-center text-xs text-amber-950">本をドラッグして棚に置く</p>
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 bottom-6 left-1/2 w-[8px] -translate-x-1/2 border-l border-[#996339] border-r border-[#57351e] shadow-[4px_2px_6px_rgba(30,15,4,0.4),0_3px_3px_rgba(25,12,3,0.5)]"
                        style={{
                          backgroundImage: `linear-gradient(to right, rgba(96,51,20,0.22), rgba(45,19,3,0.45)), ${VERTICAL_WOOD_BG}`,
                          backgroundSize: "100% 100%, 180px 280px",
                        }}
                      />
                      <button
                        type="button"
                        role="slider"
                        aria-orientation="horizontal"
                        aria-label={`${shelf.name} ${rowIndex + 1}段目の仕切り${index + 1}の位置`}
                        aria-valuemin={MIN_COMPARTMENT_PERCENT}
                        aria-valuemax={100 - MIN_COMPARTMENT_PERCENT}
                        aria-valuenow={Math.round(position)}
                        title="ドラッグまたは← →キーで仕切りを移動できます"
                        onPointerDown={(event) => {
                          dividerDrag.current = measureDivider(event, rowIndex, index);
                          event.currentTarget.setPointerCapture(event.pointerId);
                        }}
                        onPointerMove={(event) => {
                          if (event.buttons !== 1) return;
                          const bounds = dividerDrag.current;
                          if (!bounds || bounds.width === 0) return;
                          requestDividerPosition(rowIndex, index, ((event.clientX - bounds.left) / bounds.width) * 100, bounds);
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                          event.preventDefault();
                          requestDividerPosition(rowIndex, index, position + (event.key === "ArrowRight" ? 2 : -2), measureDivider(event, rowIndex, index));
                        }}
                        onLostPointerCapture={() => {
                          dividerDrag.current = null;
                          onCommitDivider?.();
                        }}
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
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-3.5 z-0 h-[22px] border-t border-[#5a2f0e]/40 shadow-[inset_0_5px_8px_-3px_rgba(38,16,3,0.4)]"
                    style={{
                      backgroundImage: `linear-gradient(to bottom, rgba(48,22,5,0.3) 0%, rgba(120,62,18,0.16) 65%, rgba(80,38,10,0.18) 100%), ${HORIZONTAL_WOOD_BG}`,
                      backgroundSize: "340px 340px",
                      backgroundPosition: "0 0",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-3.5 border-t border-[#ffebca]/70 border-b border-[#5b3112]/70 shadow-[0_10px_16px_-3px_rgba(24,10,2,0.58)]"
                    style={{
                      backgroundImage: `linear-gradient(to bottom, rgba(255,240,210,0.22) 0%, rgba(120,62,18,0.12) 55%, rgba(42,18,3,0.38) 100%), ${HORIZONTAL_WOOD_BG}`,
                      backgroundSize: "340px 340px",
                      backgroundPosition: "0 0",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
          </div>
          <div
            aria-hidden="true"
            className="relative z-20 w-3 shrink-0 border-l border-[#6b3c17]/65 shadow-[inset_2px_0_4px_rgba(35,16,3,0.35),-3px_0_8px_rgba(32,14,2,0.35)]"
            style={{
              backgroundImage: `linear-gradient(to left, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
              backgroundSize: "320px 320px",
              backgroundPosition: "120px 0",
            }}
          />
        </div>
        <div
          aria-hidden="true"
          className="relative z-20 h-2.5 shrink-0 border-t border-[#e8bc86]/40"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(80,38,10,0.2), rgba(40,16,3,0.45)), ${HORIZONTAL_WOOD_BG}`,
            backgroundSize: "340px 340px",
            backgroundPosition: "80px 40px",
          }}
        />
      </div>

      </div>
      {children}
      {footer}
    </section>
  );
}
