// src/app/(dashboard)/_components/bookshelf/MyShelvesPanel.tsx
import { useState, type DragEventHandler } from "react";
import { Expand, Minimize2, Plus, Trash2 } from "lucide-react";
import { OutlineButton } from "@/components/ui/OutlineButton";
import { Panel } from "@/components/ui/Panel";
import { DropSlot } from "./DropSlot";
import { buildDefaultBookLocations, ShelfCard, type ShelfBookLocation, type ShelfView } from "./ShelfCard";
import type { TileBook } from "./BookTile";
import { EMPTY_SHELF_LAYOUT, type ShelfLayoutView } from "./shelfLayout";

type MyShelvesPanelProps = {
  shelves: ShelfView[];
  onDropBook?: (
    shelfId: string,
    bookId: string,
    beforeBookId?: string,
    location?: ShelfBookLocation,
    displayedLocations?: Record<string, ShelfBookLocation>,
  ) => void;
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragEnd?: DragEventHandler<HTMLElement>;
  draggingBookId?: string | null;
  onCreateShelf?: () => void;
  onBookClick?: (book: TileBook) => void;
  onDeleteShelf?: (shelf: ShelfView) => void;
  layouts?: Record<string, ShelfLayoutView>;
  onChangeRowCount?: (
    shelfId: string,
    rowCount: number,
    displayedLocations: Record<string, ShelfBookLocation>,
  ) => void;
  onAddDivider?: (shelfId: string, row: number) => void;
  onMoveDivider?: (shelfId: string, row: number, index: number, position: number) => void;
  onCommitDivider?: () => void;
  onRemoveDivider?: (shelfId: string, row: number, index: number) => void;
  fullScreenShelfId?: string | null;
  onToggleFullScreen?: (shelfId: string) => void;
  fullScreen?: boolean;
  /** 保存中はボタンを押せなくする */
  busy?: boolean;
};

export function MyShelvesPanel({
  shelves,
  onDropBook,
  onDragStart,
  onDragEnd,
  draggingBookId = null,
  onCreateShelf,
  onBookClick,
  onDeleteShelf,
  layouts = {},
  onChangeRowCount,
  onAddDivider,
  onMoveDivider,
  onCommitDivider,
  onRemoveDivider,
  fullScreenShelfId = null,
  onToggleFullScreen,
  fullScreen = false,
  busy = false,
}: MyShelvesPanelProps) {
  const [activeShelfId, setActiveShelfId] = useState<string | null>(null);
  const [activeDropCell, setActiveDropCell] = useState<{ shelfId: string; row: number; compartment: number } | null>(null);
  const [sortByShelf, setSortByShelf] = useState<Record<string, "manual" | "score" | "author">>({});

  return (
    <Panel
      title="マイ本棚"
      description={fullScreen ? "Escキーまたは「通常表示」で戻れます" : "本を置きたい棚へドラッグしてください"}
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!fullScreen && (
            <OutlineButton size="sm" className="gap-1.5 !inline-flex !h-10 !shrink-0 !items-center !justify-center !whitespace-nowrap !rounded-[5px] !border-[#315944] !bg-[#315944] !px-3 !text-sm !text-white hover:!bg-[#264936]" onClick={onCreateShelf} disabled={busy || !onCreateShelf}>
              <Plus className="h-3.5 w-3.5" aria-hidden />
              棚を作成
            </OutlineButton>
          )}
        </div>
      }
      className={fullScreen ? "!rounded-[5px] flex h-full min-h-0 min-w-0 flex-col shadow-sm" : "!rounded-[5px] min-w-0 shadow-sm"}
    >
      <div className={fullScreen ? "min-h-0 flex-1 space-y-3 overflow-y-auto pr-1" : "space-y-3"}>
        {shelves.length === 0 && (
          <DropSlot
            title="まだ本棚がありません"
            description="「棚を作成」から、最初の本棚を作ってください"
          />
        )}
        {shelves.map((shelf) => {
          const sort = sortByShelf[shelf.id] ?? "manual";
          const { rowCount, dividers: dividerPositions, cells } = layouts[shelf.id] ?? EMPTY_SHELF_LAYOUT;
          const isFullScreen = fullScreenShelfId === shelf.id;
          const sortedShelf = {
            ...shelf,
            books: [...shelf.books].sort((left, right) => {
              if (sort === "score") return (right.score ?? -1) - (left.score ?? -1); // 未計算（null）の本は最後
              if (sort === "author") return left.author.localeCompare(right.author, "ja");
              return 0;
            }),
          };
          const bookLocations = {
            ...buildDefaultBookLocations(sortedShelf.books, rowCount, dividerPositions),
            ...cells,
          };
          const minimumRowCount = Math.max(
            1,
            ...shelf.books.map((book) => (bookLocations[book.id]?.row ?? 0) + 1),
          );
          return (
            <ShelfCard
              key={shelf.id}
              shelf={sortedShelf}
              rowCount={rowCount}
              dividerPositionsByRow={dividerPositions}
              bookLocations={bookLocations}
              activeDropTarget={activeDropCell?.shelfId === shelf.id ? activeDropCell : null}
              onMoveDivider={(row, index, position) => onMoveDivider?.(shelf.id, row, index, position)}
              onCommitDivider={onCommitDivider}
              onRemoveDivider={(row, index) => onRemoveDivider?.(shelf.id, row, index)}
              onAddDivider={(row) => onAddDivider?.(shelf.id, row)}
              highlight={activeShelfId === shelf.id}
              aside={
                <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-1.5 sm:w-auto sm:flex-1 sm:justify-end">
                  <label className="flex items-center gap-1 text-[10px] text-neutral-500">
                    並び
                    <select
                      value={sort}
                      onChange={(event) => setSortByShelf((current) => ({ ...current, [shelf.id]: event.target.value as "manual" | "score" | "author" }))}
                      className="h-9 rounded-[5px] border border-[#dedbd0] bg-white px-2 text-[11px] text-[#294a3a] focus:outline-none focus:ring-2 focus:ring-[#315944]/15"
                      aria-label={`${shelf.name}の並び順`}
                    >
                      <option value="manual">手動</option>
                      <option value="score">お宝度順</option>
                      <option value="author">著者順</option>
                    </select>
                  </label>
                  <label className="flex h-10 items-center gap-1 rounded-[5px] border border-[#dedbd0] bg-white px-3 text-[11px] text-[#294a3a]">
                    段数
                    <select
                      value={rowCount}
                      onChange={(event) => onChangeRowCount?.(shelf.id, Number(event.target.value), bookLocations)}
                      aria-label={`${shelf.name}の段数`}
                      className="max-w-12 bg-transparent font-medium text-neutral-800 outline-none focus-visible:ring-2 focus-visible:ring-[#315944]/25"
                    >
                      {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count} disabled={count < minimumRowCount}>{count}</option>)}
                    </select>
                  </label>
                  <button
                    type="button"
                    aria-label={isFullScreen ? `${shelf.name}を通常表示に戻す` : `${shelf.name}を全画面表示`}
                    title={isFullScreen ? "通常表示に戻す" : "全画面表示"}
                    onClick={() => onToggleFullScreen?.(shelf.id)}
                    className="inline-flex h-10 items-center gap-1 rounded-[5px] border border-[#dedbd0] bg-white px-3 text-[11px] font-semibold text-[#294a3a] transition-colors hover:bg-[#f6f4ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315944]/25"
                  >
                    {isFullScreen ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
                    <span className="hidden sm:inline">{isFullScreen ? "戻る" : "全画面"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShelf?.(shelf)}
                    disabled={busy || !onDeleteShelf}
                    aria-label={`${shelf.name}を削除`}
                    title="棚を削除"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#dedbd0] bg-white text-rose-700 transition-colors hover:bg-rose-50 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              }
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              draggingBookId={draggingBookId}
              onBookClick={onBookClick}
              onDragOver={(event) => {
                if (!onDropBook) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setActiveShelfId(shelf.id);
                const section = (event.target as HTMLElement).closest<HTMLElement>("[data-row-section]");
                setActiveDropCell(section ? {
                  shelfId: shelf.id,
                  row: Number(section.dataset.rowIndex),
                  compartment: Number(section.dataset.sectionIndex),
                } : null);
              }}
              onDragLeave={(event) => {
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
                setActiveShelfId(null);
                setActiveDropCell(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const bookId = event.dataTransfer.getData("text/plain");
                const target = event.target as HTMLElement;
                // ドラッグ中の本はマウスに反応しないので、本そのものではなく外側の枠で探す。
                // 本で探すと、元の場所で離したときに「何もない所に置いた」扱いになり、末尾へ移ってしまう
                const targetBookId = target.closest<HTMLElement>("[data-drop-book-id]")?.dataset.dropBookId;
                const targetSection = target.closest<HTMLElement>("[data-row-section]");
                const location = targetSection
                  ? { row: Number(targetSection.dataset.rowIndex), compartment: Number(targetSection.dataset.sectionIndex) }
                  : targetBookId ? bookLocations[targetBookId] : undefined;
                setActiveShelfId(null);
                setActiveDropCell(null);
                if (bookId) {
                  const isReordering = shelf.books.some((book) => book.id === bookId);
                  if (isReordering && sort !== "manual") {
                    setSortByShelf((current) => ({ ...current, [shelf.id]: "manual" }));
                  }
                  onDropBook?.(shelf.id, bookId, targetBookId, location, bookLocations);
                }
              }}
            />
          );
        })}
      </div>
    </Panel>
  );
}
