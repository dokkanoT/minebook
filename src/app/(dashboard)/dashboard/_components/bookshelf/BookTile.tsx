// src/app/(dashboard)/_components/bookshelf/BookTile.tsx
import type { DragEventHandler, ReactNode } from "react";
import { GripVertical } from "lucide-react";

export type TileBook = {
  id: string;
  title: string;
  author: string;
  category: string;
  /** ページ数。DB にはまだないので、ない本は最小の幅で表示する */
  pageCount?: number;
  /** お宝度。まだ計算していない本は null */
  score: number | null;
  /** 購入・保留・見送り。未選択は null */
  status?: BookStatus | null;
};

export type BookStatus = "purchased" | "pending" | "skip";

/** ステータスの表示名と色（スマホのホームのバッジと揃える） */
export const BOOK_STATUS: Record<BookStatus, { label: string; className: string }> = {
  purchased: { label: "購入済", className: "border-emerald-300 bg-emerald-100 text-emerald-800" },
  pending: { label: "保留中", className: "border-amber-300 bg-amber-100 text-amber-800" },
  skip: { label: "見送り", className: "border-neutral-300 bg-neutral-100 text-neutral-600" },
};

function StatusBadge({ status }: { status: BookStatus }) {
  const { label, className } = BOOK_STATUS[status];
  return (
    <span className={`inline-block whitespace-nowrap rounded-[5px] border px-2 py-0.5 text-[11px] font-bold ${className}`}>
      {label}
    </span>
  );
}

// 背表紙の色。キーは DB の categories.name（未分類・その他はグレー）
// Tailwind はクラス名を文字列のまま探すので、クラスと色コードを両方書いておく
const CATEGORY_SPINE: Record<string, { className: string; color: string }> = {
  "小説・文学": { className: "bg-sky-800", color: "#075985" },
  ライトノベル: { className: "bg-pink-800", color: "#9d174d" },
  漫画: { className: "bg-rose-800", color: "#9f1239" },
  "絵本・児童書": { className: "bg-orange-800", color: "#9a3412" },
  "ビジネス・経済": { className: "bg-blue-800", color: "#1e40af" },
  "パソコン・IT": { className: "bg-cyan-800", color: "#155e75" },
  "科学・技術・医学": { className: "bg-emerald-800", color: "#065f46" },
  "人文・思想・社会": { className: "bg-amber-800", color: "#92400e" },
  "趣味・スポーツ・芸術": { className: "bg-violet-800", color: "#5b21b6" },
  "暮らし・健康・旅行": { className: "bg-lime-800", color: "#3f6212" },
  "語学・学習・資格": { className: "bg-indigo-800", color: "#3730a3" },
};

export const CATEGORY_SPINE_CLASS: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_SPINE).map(([name, { className }]) => [name, className]),
);

export const MIN_SPINE_WIDTH = 52;
const MAX_SPINE_WIDTH = 92;

export function getSpineWidth(pageCount?: number) {
  if (pageCount === undefined) return MIN_SPINE_WIDTH;
  return Math.max(MIN_SPINE_WIDTH, Math.min(MAX_SPINE_WIDTH, Math.round(44 + pageCount / 18)));
}

export function getSpineColor(category: string) {
  return CATEGORY_SPINE[category]?.color ?? "#404040";
}

const formatScore = (score: number | null) => (score === null ? "—" : String(score));

// 読み上げ用の説明（ページ数・ステータスはあるときだけ）
function describeBook(book: TileBook) {
  return [
    book.title,
    book.author,
    book.category,
    book.pageCount !== undefined ? `${book.pageCount}ページ` : null,
    `お宝度${formatScore(book.score)}`,
    book.status ? BOOK_STATUS[book.status].label : null,
  ]
    .filter(Boolean)
    .join("、");
}

/** default: 通常 / dragging: ドラッグ中 / selected: 選択中 */
export type TileState = "default" | "dragging" | "selected";
type CoverSize = "short" | "tall";

const STATE_CLASS: Record<TileState, string> = {
  default: "border border-neutral-300 bg-white",
  dragging: "-rotate-2 border-2 border-neutral-900 bg-white shadow-lg",
  selected: "border-2 border-neutral-900 bg-white",
};

const COVER_CLASS: Record<CoverSize, string> = {
  short: "h-14",
  tall: "h-24",
};

type BookTileProps = {
  book: TileBook;
  state?: TileState;
  cover?: CoverSize;
  variant?: "card" | "spine" | "row";
  badge?: ReactNode;
  /** つまめることを示すグリップを表示する */
  handle?: boolean;
  draggable?: boolean;
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragEnd?: DragEventHandler<HTMLElement>;
  onSelect?: (book: TileBook) => void;
};

export function BookTile({
  book,
  state = "default",
  cover = "short",
  variant = "card",
  badge,
  handle = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  onSelect,
}: BookTileProps) {
  const dragProps = {
    draggable,
    "data-book-id": book.id,
    onDragStart,
    onDragEnd,
  };

  if (variant === "spine") {
    return (
      <button
        {...dragProps}
        type="button"
        aria-label={describeBook(book)}
        title={book.status ? `${book.title}（${BOOK_STATUS[book.status].label}）` : book.title}
        aria-grabbed={state === "dragging"}
        onClick={() => onSelect?.(book)}
        style={{
          width: getSpineWidth(book.pageCount),
          height: "100%",
          backgroundColor: getSpineColor(book.category),
          boxShadow: "inset 1px 0 2px rgba(255,255,255,.25), inset -2px 0 3px rgba(0,0,0,.35), 5px 2px 8px -2px rgba(25,12,3,.55)",
        }}
        className={`relative flex shrink-0 flex-col items-center justify-between rounded-t-[4px] border border-black/25 px-1.5 py-3 text-white transition-[transform,filter] duration-200 ease-out hover:-translate-y-1 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 ${
          state === "dragging"
            ? "pointer-events-none opacity-0"
            : ""
        } ${handle ? `${state === "dragging" ? "cursor-grabbing" : "cursor-grab"} select-none` : ""}`}
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[4px] rounded-t-[4px] bg-[repeating-linear-gradient(0deg,#d6cbb6_0px,#f3ead9_1px,#e4dac8_2px)] opacity-90" />
        <span aria-hidden className="pointer-events-none absolute inset-x-1 top-2 border-t border-white/30" />
        <span aria-hidden className="pointer-events-none absolute inset-x-1 bottom-2 border-t border-white/25" />
        {handle && <GripVertical className="absolute right-0.5 top-2 h-3 w-3 text-white/55" aria-hidden />}
        <span className="pointer-events-none absolute inset-x-2 top-4 bottom-9 flex items-center justify-center overflow-hidden">
          <span className="max-h-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-bold leading-tight drop-shadow-sm" style={{ writingMode: "vertical-rl" }}>
            {book.title}
          </span>
        </span>
        <span className="pointer-events-none absolute inset-x-1 bottom-3 text-center text-[10px] font-bold text-white/75">{formatScore(book.score)}</span>
      </button>
    );
  }

  if (variant === "row") {
    return (
      <article
        {...dragProps}
        aria-label={describeBook(book)}
        aria-grabbed={false}
        className={`flex min-w-0 items-center gap-3 rounded-[5px] border px-2.5 py-2 transition-colors ${
          state === "selected"
            ? STATE_CLASS.selected
            : "border-neutral-200 bg-white hover:border-neutral-400 hover:bg-neutral-50"
        } ${state === "dragging" ? "opacity-0" : ""} ${handle ? "cursor-grab select-none" : ""}`}
      >
        {handle && <GripVertical className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />}
        <div className={`h-11 w-7 shrink-0 border border-neutral-300 ${CATEGORY_SPINE_CLASS[book.category] ?? "bg-neutral-300"}`} aria-hidden />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xs font-bold text-neutral-900">{book.title}</h3>
          <p className="mt-0.5 truncate text-[11px] text-neutral-600">{book.author} ・ {book.category}</p>
          <p className="mt-0.5 text-[10px] font-medium text-neutral-500">お宝度 {formatScore(book.score)}</p>
        </div>
        {(badge || book.status) && (
          <div className="flex shrink-0 flex-col items-end gap-1">
            {book.status && <StatusBadge status={book.status} />}
            {badge}
          </div>
        )}
      </article>
    );
  }

  return (
    <article
      {...dragProps}
      aria-grabbed={false}
      className={`rounded-[5px] p-2 transition-all duration-200 ${STATE_CLASS[state]} ${handle ? "cursor-grab select-none" : ""}`}
    >
      <div className={`relative flex items-center justify-center bg-neutral-200 ${COVER_CLASS[cover]}`}>
        <span className={`absolute inset-x-0 top-0 h-1 ${CATEGORY_SPINE_CLASS[book.category] ?? "bg-neutral-500"}`} aria-hidden />
        {handle && (
          <GripVertical
            className="absolute right-0.5 top-0.5 h-3.5 w-3.5 text-neutral-500"
            aria-hidden
          />
        )}
        <div className="flex aspect-[2/3] h-4/5 items-center justify-center border border-neutral-300 bg-neutral-100 text-[9px] text-neutral-500">
          書影
        </div>
      </div>
      <h3 className="mt-2 truncate text-xs font-bold">{book.title}</h3>
      <p className="mt-0.5 truncate text-[11px] text-neutral-600">{book.author}</p>
      <p className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-neutral-600">
        <span className="truncate">{book.category}</span>
        <span className="shrink-0 font-bold text-neutral-900">お宝度 {formatScore(book.score)}</span>
      </p>
      {(badge || book.status) && (
        <div className="mt-2 flex flex-wrap gap-1">
          {book.status && <StatusBadge status={book.status} />}
          {badge}
        </div>
      )}
    </article>
  );
}
