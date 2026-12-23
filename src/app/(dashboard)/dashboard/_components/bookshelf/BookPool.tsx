"use client";

import { useMemo, useState, type DragEventHandler } from "react";
import { GripVertical, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { BOOK_STATUS, BookTile, type BookStatus, type TileBook } from "./BookTile";

export type PoolBook = TileBook & {
  /** いずれかの棚に置かれているか */
  placed: boolean;
};

type PlacementFilter = "all" | "unplaced";
type StatusFilter = "all" | BookStatus | "none";

const STATUS_OPTIONS = Object.entries(BOOK_STATUS) as [BookStatus, { label: string }][];

type BookPoolProps = {
  books: PoolBook[];
  shelves: { id: string; name: string }[];
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragEnd?: DragEventHandler<HTMLElement>;
  onDropBook?: (bookId: string) => void;
  onQuickAdd?: (bookId: string, shelfId: string) => void;
  dropActive?: boolean;
  draggingBookId?: string | null;
};

const FIELD_CLASS =
  "h-9 rounded-[5px] border border-[#dedbd0] bg-white px-3 text-xs transition-colors placeholder:text-neutral-400 focus:border-[#315944] focus:outline-none focus:ring-2 focus:ring-[#315944]/15";

// 開いた選択肢が一覧の下にはみ出すとき、見える位置までスクロールする
const scrollIntoView = (element: HTMLElement | null) => element?.scrollIntoView({ block: "nearest" });

export function BookPool({
  books,
  shelves,
  onDragStart,
  onDragEnd,
  onDropBook,
  onQuickAdd,
  dropActive = false,
  draggingBookId = null,
}: BookPoolProps) {
  const [placement, setPlacement] = useState<PlacementFilter>("unplaced");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [quickAddBookId, setQuickAddBookId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: books.length,
      unplaced: books.filter((book) => !book.placed).length,
    }),
    [books],
  );

  const filtered = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return books.filter(
      (book) =>
        (placement === "all" || !book.placed) &&
        (status === "all" || (status === "none" ? !book.status : book.status === status)) &&
        (query === "" ||
          book.title.toLowerCase().includes(query) ||
          book.author.toLowerCase().includes(query)),
    );
  }, [books, placement, keyword, status]);

  const tabs: { value: PlacementFilter; label: string }[] = [
    { value: "unplaced", label: "未配置" },
    { value: "all", label: "すべて" },
  ];

  return (
    <Panel
      title="収集プール"
      
      className="!rounded-[5px] shadow-sm lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100vh-7rem)] lg:min-h-0 lg:flex-col"
    >
      <div
        onDragOver={(event) => {
          if (onDropBook) event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          const bookId = event.dataTransfer.getData("text/plain");
          if (bookId) onDropBook?.(bookId);
        }}
        className={`rounded-[5px] transition-colors lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden ${dropActive ? "ring-2 ring-[#315944] ring-offset-2" : ""}`}
      >
        <div className="grid grid-cols-2 gap-1 rounded-[5px] bg-[#f6f4ef] p-1">
          {tabs.map((tab) => {
            const active = placement === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setPlacement(tab.value)}
                aria-pressed={active}
                className={`flex items-center justify-between rounded-[5px] border px-2.5 py-2 text-xs transition-colors ${
                  active
                    ? "border-[#315944] bg-[#315944] font-semibold text-white"
                    : "border-[#dedbd0] bg-white text-[#294a3a] hover:bg-[#f6f4ef]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">{counts[tab.value]}冊</span>
              </button>
            );
          })}
        </div>

        <label className="relative mt-2 block">
          <span className="sr-only">タイトル・著者で検索</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" aria-hidden />
          <input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="タイトル・著者で検索"
            className={`${FIELD_CLASS} w-full pl-8`}
          />
        </label>
        <label className="relative mt-2 block">
          <span className="sr-only">ステータスで絞り込む</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className={`${FIELD_CLASS} w-full`}
          >
            <option value="all">ステータス：すべて</option>
            {STATUS_OPTIONS.map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            <option value="none">未選択</option>
          </select>
        </label>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-neutral-500">条件に一致する本はありません。</p>
        ) : (
          <div className="mt-2 max-h-[30rem] space-y-1.5 overflow-y-auto pr-1 lg:min-h-0 lg:max-h-none lg:flex-1">
            {filtered.map((book) => (
              <div key={book.id} className="relative">
                <BookTile
                  book={book}
                  state={draggingBookId === book.id ? "dragging" : "default"}
                  variant="row"
                  handle
                  draggable={Boolean(!book.placed && onDragStart)}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                  badge={
                    book.placed ? (
                      <Badge variant="muted">配置済み</Badge>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuickAddBookId((current) => current === book.id ? null : book.id)}
                        className="rounded-[5px] border border-[#dedbd0] bg-white px-3 py-2 text-[10px] font-semibold text-[#294a3a] transition-colors hover:border-[#315944] hover:bg-[#f6f4ef]"
                        aria-expanded={quickAddBookId === book.id}
                      >
                        棚に置く
                      </button>
                    )
                  }
                />
                {/* 一覧はスクロールするので、重ねて出すと下が切れる。行の下に並べて出し、棚が多いときは中でスクロールさせる */}
                {quickAddBookId === book.id && !book.placed && (
                  <div ref={scrollIntoView} className="mt-1 max-h-48 overflow-y-auto overscroll-contain rounded-[5px] border border-[#dedbd0] bg-white p-1">
                    {shelves.length === 0 && (
                      <p className="px-2 py-2 text-[11px] text-neutral-600">先に「棚を作成」から棚を作ってください</p>
                    )}
                    {shelves.map((shelf) => (
                      <button
                        key={shelf.id}
                        type="button"
                        onClick={() => {
                          onQuickAdd?.(book.id, shelf.id);
                          setQuickAddBookId(null);
                        }}
                        className="block w-full rounded-[5px] px-2 py-2 text-left text-[11px] text-[#294a3a] hover:bg-[#f6f4ef]"
                      >
                        {shelf.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-neutral-500">
          <GripVertical className="h-3 w-3" aria-hidden /> 本をつかんで右の棚へ移動
        </div>
      </div>
    </Panel>
  );
}
