"use client";

import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type DragEventHandler,
} from "react";
import { unstable_rethrow } from "next/navigation";
import { AlertCircle, CheckCircle2, RotateCcw, X } from "lucide-react";
import {
  createShelf as createShelfAction,
  deleteShelf as deleteShelfAction,
  placeOnShelf,
  removeFromShelf,
} from "@/features/shelves/actions";
import type { ActionResult } from "@/lib/utils/action-result";
import { BookPool } from "./BookPool";
import { MyShelvesPanel } from "./MyShelvesPanel";
import {
  buildDefaultBookLocations,
  getRequiredShelfCellWidth,
  getRequiredShelfWidthForBooks,
  type ShelfBookLocation,
  type ShelfView,
} from "./ShelfCard";
import { getSpineColor, getSpineWidth, type TileBook } from "./BookTile";
import type { BookshelfView } from "../../_data/fromBookshelf";

const SHELF_COLORS = [
  { value: "slate", label: "グレー", className: "bg-slate-500" },
  { value: "rose", label: "ピンク", className: "bg-rose-500" },
  { value: "amber", label: "イエロー", className: "bg-amber-500" },
  { value: "emerald", label: "グリーン", className: "bg-emerald-500" },
  { value: "sky", label: "ブルー", className: "bg-sky-500" },
  { value: "violet", label: "パープル", className: "bg-violet-500" },
] as const;

type Notice = { message: string; tone: "success" | "return" | "delete" | "warning" | "error" };

type ShelfColor = NonNullable<ShelfView["color"]>;

const formatScore = (score: number | null) => (score === null ? "—" : String(score));

// 保存が終わる前に画面だけ先に動かすための操作。保存に失敗すると元に戻る
type OptimisticMove =
  | { type: "place"; bookId: string; shelfId: string; beforeBookId?: string }
  | { type: "unplace"; bookId: string }
  | { type: "deleteShelf"; shelfId: string };

function applyMove(view: BookshelfView, move: OptimisticMove): BookshelfView {
  if (move.type === "deleteShelf") {
    const shelf = view.shelves.find((item) => item.id === move.shelfId);
    if (!shelf) return view;
    const returnedIds = new Set(shelf.books.map((book) => book.id));
    return {
      shelves: view.shelves.filter((item) => item.id !== move.shelfId),
      pool: view.pool.map((book) => (returnedIds.has(book.id) ? { ...book, placed: false } : book)),
    };
  }

  const book = view.pool.find((item) => item.id === move.bookId);
  if (!book) return view;

  const shelves = view.shelves.map((shelf) => {
    const books = shelf.books.filter((item) => item.id !== move.bookId);
    if (move.type !== "place" || shelf.id !== move.shelfId) return { ...shelf, books };
    const index = move.beforeBookId ? books.findIndex((item) => item.id === move.beforeBookId) : -1;
    if (index < 0) books.push(book);
    else books.splice(index, 0, book);
    return { ...shelf, books };
  });
  const pool = view.pool.map((item) =>
    item.id === move.bookId ? { ...item, placed: move.type === "place" } : item,
  );
  return { shelves, pool };
}

function getShelfCells(rowCount: number, dividerPositionsByRow: number[][]) {
  return Array.from({ length: rowCount }, (_, row) =>
    Array.from({ length: (dividerPositionsByRow[row]?.length ?? 0) + 1 }, (_, compartment) => ({ row, compartment })),
  ).flat();
}

function getLeastOccupiedCell(
  shelf: ShelfView,
  locations: Record<string, ShelfBookLocation>,
  rowCount: number,
  dividerPositionsByRow: number[][],
  canFit: (cell: ShelfBookLocation) => boolean = () => true,
) {
  const cells = getShelfCells(rowCount, dividerPositionsByRow);
  const fittingCells = cells.filter(canFit);
  const candidates = fittingCells.length > 0 ? fittingCells : cells;
  return candidates.reduce((least, cell) => {
    const cellCount = shelf.books.filter((book) => {
      const location = locations[book.id];
      return location?.row === cell.row && location.compartment === cell.compartment;
    }).length;
    const leastCount = shelf.books.filter((book) => {
      const location = locations[book.id];
      return location?.row === least.row && location.compartment === least.compartment;
    }).length;
    return cellCount < leastCount ? cell : least;
  }, candidates[0] ?? { row: 0, compartment: 0 });
}

function getCompleteBookLocations(
  shelf: ShelfView,
  rowCount: number,
  dividerPositions: number[][],
  storedLocations?: Record<string, ShelfBookLocation>,
  displayedLocations?: Record<string, ShelfBookLocation>,
) {
  return {
    ...buildDefaultBookLocations(shelf.books, rowCount, dividerPositions),
    ...(displayedLocations ?? {}),
    ...(storedLocations ?? {}),
  };
}

function getShelfCellElement(shelfId: string, location: ShelfBookLocation) {
  const shelfElement = Array.from(document.querySelectorAll<HTMLElement>("[data-shelf-id]"))
    .find((element) => element.dataset.shelfId === shelfId);
  const rowElement = Array.from(shelfElement?.querySelectorAll<HTMLElement>("[data-shelf-row]") ?? [])
    .find((element) => Number(element.dataset.rowIndex) === location.row);
  return Array.from(rowElement?.querySelectorAll<HTMLElement>("[data-row-section]") ?? [])
    .find((element) => Number(element.dataset.sectionIndex) === location.compartment);
}

function canBookFitInCell(shelfId: string, location: ShelfBookLocation, book: TileBook) {
  const section = getShelfCellElement(shelfId, location);
  if (!section) return true;

  const requiredWidth = getRequiredShelfCellWidth(section, getSpineWidth(book.pageCount), book.id);
  return requiredWidth <= section.getBoundingClientRect().width + 0.5;
}

type BookshelfWorkspaceProps = {
  /** サーバーで取得した本棚。保存のたびに refresh() で新しい値が届く */
  bookshelf: BookshelfView;
  /** カテゴリーの表示順（凡例に使う） */
  categories: string[];
};

/**
 * 本棚画面の操作（ドラッグでの配置・並べ替え・棚の作成と削除）を管理するクライアント部品。
 * 棚と本の配置は DB に保存する。棚の色・段数・仕切り・区画はまだ DB に列がないので、画面の中だけで持つ
 */
export function BookshelfWorkspace({ bookshelf, categories }: BookshelfWorkspaceProps) {
  const [view, applyOptimistic] = useOptimistic(bookshelf, applyMove);
  const [isPending, startTransition] = useTransition();
  // 棚の色は DB に保存しない（再読み込みで既定の色に戻る）
  const [colorByShelf, setColorByShelf] = useState<Record<string, ShelfColor>>({});
  const poolBooks = view.pool;
  const shelves: ShelfView[] = view.shelves.map((shelf) => ({
    ...shelf,
    color: colorByShelf[shelf.id] ?? shelf.color,
  }));
  const [draggingBookId, setDraggingBookId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selectedBook, setSelectedBook] = useState<TileBook | null>(null);
  const [shelfToDelete, setShelfToDelete] = useState<ShelfView | null>(null);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const [createShelfOpen, setCreateShelfOpen] = useState(false);
  const [newShelfName, setNewShelfName] = useState("");
  const [newShelfColor, setNewShelfColor] = useState<ShelfView["color"]>("slate");
  const [rowCountByShelf, setRowCountByShelf] = useState<Record<string, number>>({});
  const [dividerPositionsByShelf, setDividerPositionsByShelf] = useState<Record<string, number[][]>>({});
  const [bookLocationsByShelf, setBookLocationsByShelf] = useState<Record<string, Record<string, ShelfBookLocation>>>({});
  const [fullScreenShelfId, setFullScreenShelfId] = useState<string | null>(null);
  const fullScreenRef = useRef<HTMLDivElement>(null);
  const scrollBeforeFullScreen = useRef<number | null>(null);

  useEffect(() => {
    if (fullScreenShelfId) {
      if (scrollBeforeFullScreen.current === null) scrollBeforeFullScreen.current = window.scrollY;
      return;
    }
    if (scrollBeforeFullScreen.current !== null) {
      const previousScrollY = scrollBeforeFullScreen.current;
      scrollBeforeFullScreen.current = null;
      requestAnimationFrame(() => window.scrollTo({ top: previousScrollY, behavior: "instant" }));
    }
  }, [fullScreenShelfId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!selectedBook && !createShelfOpen && !shelfToDelete && !fullScreenShelfId) return;

    const closeTopDialog = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (moveMenuOpen) {
        setMoveMenuOpen(false);
      } else if (shelfToDelete) {
        setShelfToDelete(null);
      } else if (createShelfOpen) {
        setCreateShelfOpen(false);
      } else if (selectedBook) {
        setSelectedBook(null);
      } else if (fullScreenShelfId) {
        setFullScreenShelfId(null);
      }
    };

    window.addEventListener("keydown", closeTopDialog);
    return () => window.removeEventListener("keydown", closeTopDialog);
  }, [createShelfOpen, fullScreenShelfId, moveMenuOpen, selectedBook, shelfToDelete]);

  useEffect(() => {
    if (!fullScreenShelfId) return;
    const container = fullScreenRef.current;
    if (!container) return;

    const getFocusableElements = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

    getFocusableElements()[0]?.focus();
    const keepFocusInside = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusableElements = getFocusableElements();
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (!first || !last) {
        event.preventDefault();
        container.focus();
      } else if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", keepFocusInside);
    return () => document.removeEventListener("keydown", keepFocusInside);
  }, [fullScreenShelfId]);

  useEffect(() => {
    const scrollNearEdge = (event: DragEvent) => {
      if (!draggingBookId) return;
      const edge = 76;
      const height = window.innerHeight;
      if (event.clientY < edge) {
        window.scrollBy({ top: -Math.ceil((edge - event.clientY) / 3), behavior: "auto" });
      } else if (event.clientY > height - edge) {
        window.scrollBy({ top: Math.ceil((event.clientY - (height - edge)) / 3), behavior: "auto" });
      }
    };

    document.addEventListener("dragover", scrollNearEdge);
    return () => document.removeEventListener("dragover", scrollNearEdge);
  }, [draggingBookId]);

  // Server Action を呼び、結果を通知に出す。失敗したら画面は保存前の状態に戻る
  const save = <T,>(
    action: () => Promise<ActionResult<T>>,
    successNotice: Notice,
    move?: OptimisticMove,
    onSuccess?: (data: T) => void,
  ) => {
    startTransition(async () => {
      if (move) applyOptimistic(move);
      try {
        const result = await action();
        if (result.ok) {
          onSuccess?.(result.data);
          setNotice(successNotice);
        } else {
          setNotice({ message: result.error, tone: "error" });
        }
      } catch (err) {
        // ログイン切れのリダイレクトなど、Next.js の処理は止めない
        unstable_rethrow(err);
        setNotice({ message: "保存中にエラーが発生しました。もう一度お試しください", tone: "error" });
      }
    });
  };

  const handleDragStart: DragEventHandler<HTMLElement> = (event) => {
    const bookId = event.currentTarget.dataset.bookId;
    if (!bookId) return;
    event.dataTransfer.setData("text/plain", bookId);
    event.dataTransfer.effectAllowed = "move";
    const book = poolBooks.find((item) => item.id === bookId);
    if (book) {
      const preview = document.createElement("div");
      preview.setAttribute("aria-hidden", "true");
      Object.assign(preview.style, {
        position: "fixed",
        top: "-200px",
        left: "-200px",
        width: `${getSpineWidth(book.pageCount)}px`,
        height: "148px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 6px",
        border: "2px solid #171717",
        borderRadius: "3px 3px 0 0",
        background: getSpineColor(book.category),
        color: "white",
        boxShadow: "0 12px 24px rgb(0 0 0 / 28%)",
        font: "700 11px/1.2 sans-serif",
        writingMode: "vertical-rl",
      });
      const title = document.createElement("span");
      title.textContent = book.title;
      const score = document.createElement("span");
      score.textContent = formatScore(book.score);
      preview.append(title, score);
      document.body.append(preview);
      event.dataTransfer.setDragImage(preview, 18, 30);
      window.setTimeout(() => preview.remove(), 0);
    }
    setDraggingBookId(bookId);
  };

  const handleDragEnd: DragEventHandler<HTMLElement> = () => {
    setDraggingBookId(null);
  };

  const moveBookToShelf = (
    shelfId: string,
    bookId: string,
    beforeBookId?: string,
    requestedLocation?: ShelfBookLocation,
    displayedLocations?: Record<string, ShelfBookLocation>,
  ) => {
    const book = poolBooks.find((item) => item.id === bookId);
    const destination = shelves.find((shelf) => shelf.id === shelfId);
    if (!book || !destination) return;

    const currentShelf = shelves.find((shelf) => shelf.books.some((item) => item.id === bookId));
    const rowCount = rowCountByShelf[shelfId] ?? 1;
    const dividerPositions = dividerPositionsByShelf[shelfId] ?? [];
    const currentLocations = getCompleteBookLocations(
      destination,
      rowCount,
      dividerPositions,
      bookLocationsByShelf[shelfId],
      displayedLocations,
    );
    const targetLocation = requestedLocation ??
      (beforeBookId ? currentLocations[beforeBookId] : undefined) ??
      (currentShelf?.id === shelfId ? currentLocations[bookId] : undefined) ??
      getLeastOccupiedCell(destination, currentLocations, rowCount, dividerPositions,
        (cell) => canBookFitInCell(shelfId, cell, book));

    const currentLocation = currentShelf?.id === shelfId ? currentLocations[bookId] : undefined;
    const changesCell = !currentLocation || currentLocation.row !== targetLocation.row ||
      currentLocation.compartment !== targetLocation.compartment;
    if (changesCell && !canBookFitInCell(shelfId, targetLocation, book)) {
      setDraggingBookId(null);
      setNotice({
        message: `「${book.title}」が入りません。仕切りを動かして区画を広げてください`,
        tone: "warning",
      });
      return;
    }

    if (currentShelf?.id === shelfId) {
      if (beforeBookId === bookId) return;

      const reorderedBooks = [...destination.books];
      const currentIndex = reorderedBooks.findIndex((item) => item.id === bookId);
      const [movingBook] = reorderedBooks.splice(currentIndex, 1);
      const targetIndex = beforeBookId
        ? reorderedBooks.findIndex((item) => item.id === beforeBookId)
        : -1;
      reorderedBooks.splice(targetIndex < 0 ? reorderedBooks.length : targetIndex, 0, movingBook);

      const sameOrder = reorderedBooks.every((item, index) => item.id === destination.books[index]?.id);
      const oldLocation = currentLocations[bookId];
      const sameLocation = oldLocation?.row === targetLocation.row && oldLocation.compartment === targetLocation.compartment;
      if (sameOrder && sameLocation) return;

      setBookLocationsByShelf((current) => ({
        ...current,
        [shelfId]: { ...(current[shelfId] ?? currentLocations), [bookId]: targetLocation },
      }));

      setDraggingBookId(null);
      const reorderNotice: Notice = {
        message: sameLocation
          ? `「${book.title}」を並べ替えました`
          : `「${book.title}」を${targetLocation.row + 1}段目の区画へ移しました`,
        tone: "success",
      };
      // 区画だけが変わったときは DB に保存するものがない（区画は画面の中だけで持つ）
      if (sameOrder) {
        setNotice(reorderNotice);
        return;
      }
      save(
        () => placeOnShelf({ itemId: bookId, shelfId, beforeItemId: beforeBookId ?? null }),
        reorderNotice,
        { type: "place", bookId, shelfId, beforeBookId },
      );
      return;
    }

    setBookLocationsByShelf((current) => {
      const next = { ...current };
      if (currentShelf) {
        const sourceRowCount = rowCountByShelf[currentShelf.id] ?? 1;
        const sourceDividers = dividerPositionsByShelf[currentShelf.id] ?? [];
        const sourceLocations = getCompleteBookLocations(
          currentShelf,
          sourceRowCount,
          sourceDividers,
          next[currentShelf.id],
        );
        const source = { ...sourceLocations };
        delete source[bookId];
        next[currentShelf.id] = source;
      }
      next[shelfId] = {
        ...currentLocations,
        ...(next[shelfId] ?? {}),
        [bookId]: targetLocation,
      };
      return next;
    });
    setDraggingBookId(null);
    const isShelfMove = Boolean(currentShelf && currentShelf.id !== shelfId);
    save(
      () => placeOnShelf({ itemId: bookId, shelfId, beforeItemId: beforeBookId ?? null }),
      {
        message: isShelfMove ? `「${book.title}」を別の棚へ移動しました` : `「${book.title}」を本棚に追加しました`,
        tone: "success",
      },
      { type: "place", bookId, shelfId, beforeBookId },
    );
  };

  const moveBookToPool = (bookId: string) => {
    const book = poolBooks.find((item) => item.id === bookId);
    if (!book?.placed) return;

    setBookLocationsByShelf((current) => Object.fromEntries(
      Object.entries(current).map(([shelfId, locations]) => {
        const nextLocations = { ...locations };
        delete nextLocations[bookId];
        return [shelfId, nextLocations];
      }),
    ));
    setDraggingBookId(null);
    save(
      () => removeFromShelf({ itemId: bookId }),
      { message: `「${book.title}」を収集プールに戻しました`, tone: "return" },
      { type: "unplace", bookId },
    );
  };

  const deleteShelf = (shelfId: string) => {
    const shelf = shelves.find((item) => item.id === shelfId);
    if (!shelf) return;

    const returnedBookIds = new Set(shelf.books.map((book) => book.id));
    setBookLocationsByShelf((current) => {
      const next = { ...current };
      delete next[shelfId];
      return next;
    });
    setDividerPositionsByShelf((current) => {
      const next = { ...current };
      delete next[shelfId];
      return next;
    });
    setRowCountByShelf((current) => {
      const next = { ...current };
      delete next[shelfId];
      return next;
    });
    if (selectedBook && returnedBookIds.has(selectedBook.id)) setSelectedBook(null);
    setShelfToDelete(null);
    if (fullScreenShelfId === shelfId) setFullScreenShelfId(null);
    // 棚を消すと、中の本は DB 側で未配置に戻る（shelf_id が null になる）
    save(
      () => deleteShelfAction({ id: shelfId }),
      { message: `「${shelf.name}」を削除しました`, tone: "delete" },
      { type: "deleteShelf", shelfId },
    );
  };

  const createShelf = () => {
    const name = newShelfName.trim();
    if (!name || isPending) return;
    const color = newShelfColor ?? "slate";
    save(
      () => createShelfAction({ name }),
      { message: `「${name}」を作成しました`, tone: "success" },
      undefined,
      ({ id }) => setColorByShelf((current) => ({ ...current, [id]: color })),
    );
    setNewShelfName("");
    setNewShelfColor("slate");
    setCreateShelfOpen(false);
  };

  const addShelfDivider = (shelfId: string, row: number) => {
    const shelf = shelves.find((item) => item.id === shelfId);
    if (!shelf) return;
    const rowCount = rowCountByShelf[shelfId] ?? 1;
    const rows = dividerPositionsByShelf[shelfId] ?? [];
    const locations = getCompleteBookLocations(
      shelf,
      rowCount,
      rows,
      bookLocationsByShelf[shelfId],
    );
    const positions = [...(rows[row] ?? [])];
    if (positions.length >= 4) return;

    const boundaries = [0, ...positions, 100];
    const shelfElement = Array.from(document.querySelectorAll<HTMLElement>("[data-shelf-id]"))
      .find((element) => element.dataset.shelfId === shelfId);
    const rowElement = Array.from(shelfElement?.querySelectorAll<HTMLElement>("[data-shelf-row]") ?? [])
      .find((element) => Number(element.dataset.rowIndex) === row);
    const rowWidth = rowElement?.clientWidth ?? 0;
    const sections = Array.from(rowElement?.querySelectorAll<HTMLElement>("[data-row-section]") ?? []);
    const candidates = boundaries.slice(0, -1).map((start, compartment) => {
      const end = boundaries[compartment + 1];
      const books = shelf.books.filter((book) => {
        const location = locations[book.id];
        return location?.row === row && location.compartment === compartment;
      });
      const section = sections.find((element) => Number(element.dataset.sectionIndex) === compartment);
      const fallbackWidth = books.reduce((total, book) => total + getSpineWidth(book.pageCount), 0) +
        Math.max(0, books.length - 1) * 6 + (books.length ? 39 : 0);
      const requiredWidth = section
        ? getRequiredShelfCellWidth(section, 0, undefined, true)
        : fallbackWidth;
      const usedPercent = rowWidth ? (requiredWidth / rowWidth) * 100 : 0;
      const minimumOffset = books.length ? usedPercent + 3 : 4;
      return { start, end, compartment, books, usedPercent, minimumOffset, gap: end - start };
    }).filter((candidate) => candidate.gap >= candidate.minimumOffset + 4);
    if (candidates.length === 0) return;
    candidates.sort((left, right) => {
      const leftEmpty = left.books.length === 0;
      const rightEmpty = right.books.length === 0;
      if (leftEmpty !== rightEmpty) return leftEmpty ? -1 : 1;
      return right.gap - left.gap;
    });
    const chosen = candidates[0];
    const preferredOffset = chosen.books.length
      ? Math.max(chosen.gap * 0.58, chosen.minimumOffset)
      : chosen.gap / 2;
    const nextPosition = chosen.start + Math.min(chosen.gap - 4, Math.max(chosen.minimumOffset, preferredOffset));
    const nextPositions = [...positions, nextPosition].sort((a, b) => a - b);
    const nextRows = [...rows];
    nextRows[row] = nextPositions;

    setBookLocationsByShelf((current) => {
      const nextLocations = { ...locations, ...(current[shelfId] ?? {}) };
      for (const book of shelf.books) {
        const location = nextLocations[book.id];
        if (location?.row === row && location.compartment > chosen.compartment) {
          nextLocations[book.id] = { ...location, compartment: location.compartment + 1 };
        }
      }
      return { ...current, [shelfId]: nextLocations };
    });
    setDividerPositionsByShelf((current) => {
      const next = [...(current[shelfId] ?? [])];
      next[row] = nextPositions;
      return { ...current, [shelfId]: next };
    });
  };

  const moveShelfDivider = (shelfId: string, row: number, index: number, position: number) => {
    setDividerPositionsByShelf((current) => {
      const rows = [...(current[shelfId] ?? [])];
      const positions = [...(rows[row] ?? [])];
      const min = index === 0 ? 4 : positions[index - 1] + 4;
      const max = index === positions.length - 1 ? 96 : positions[index + 1] - 4;
      positions[index] = Math.min(max, Math.max(min, position));
      rows[row] = positions;
      return { ...current, [shelfId]: rows };
    });
  };

  const removeShelfDivider = (shelfId: string, row: number, index: number) => {
    const shelf = shelves.find((item) => item.id === shelfId);
    if (!shelf) return;
    const rowCount = rowCountByShelf[shelfId] ?? 1;
    const rows = dividerPositionsByShelf[shelfId] ?? [];
    const locations = getCompleteBookLocations(
      shelf,
      rowCount,
      rows,
      bookLocationsByShelf[shelfId],
    );
    setBookLocationsByShelf((current) => {
      const nextLocations = { ...locations, ...(current[shelfId] ?? {}) };
      for (const book of shelf.books) {
        const location = nextLocations[book.id];
        if (location?.row === row && location.compartment > index) {
          nextLocations[book.id] = { ...location, compartment: location.compartment - 1 };
        }
      }
      return { ...current, [shelfId]: nextLocations };
    });
    setDividerPositionsByShelf((current) => {
      const rows = [...(current[shelfId] ?? [])];
      rows[row] = (rows[row] ?? []).filter((_, positionIndex) => positionIndex !== index);
      return { ...current, [shelfId]: rows };
    });
  };

  const changeShelfRowCount = (
    shelfId: string,
    rowCount: number,
    displayedLocations: Record<string, ShelfBookLocation>,
    displayedBooks: TileBook[],
  ) => {
    const shelf = shelves.find((item) => item.id === shelfId);
    if (!shelf) return;
    const dividerPositions = dividerPositionsByShelf[shelfId] ?? [];
    const currentRowCount = rowCountByShelf[shelfId] ?? 1;
    const storedLocations = bookLocationsByShelf[shelfId];
    const currentLocations = getCompleteBookLocations(
      shelf,
      currentRowCount,
      dividerPositions,
      storedLocations,
      displayedLocations,
    );

    if (rowCount >= currentRowCount) {
      setBookLocationsByShelf((current) => ({
        ...current,
        [shelfId]: storedLocations
          ? currentLocations
          : buildDefaultBookLocations(displayedBooks, rowCount, dividerPositions),
      }));
      setRowCountByShelf((current) => ({ ...current, [shelfId]: rowCount }));
      return;
    }

    const cells = getShelfCells(rowCount, dividerPositions);
    const nextLocations: Record<string, ShelfBookLocation> = {};
    const booksByCell = new Map(cells.map((cell) => [`${cell.row}:${cell.compartment}`, [] as TileBook[]]));
    const booksToPlace: TileBook[] = [];

    for (const book of shelf.books) {
      const oldLocation = currentLocations[book.id];
      const isValid = oldLocation && cells.some(
        (cell) => cell.row === oldLocation.row && cell.compartment === oldLocation.compartment,
      );
      if (!isValid) {
        booksToPlace.push(book);
        continue;
      }

      const key = `${oldLocation.row}:${oldLocation.compartment}`;
      booksByCell.get(key)?.push(book);
      nextLocations[book.id] = oldLocation;
    }

    const cellFits = (cell: ShelfBookLocation, books: TileBook[]) => {
      const section = getShelfCellElement(shelfId, cell);
      if (!section) return false;
      return getRequiredShelfWidthForBooks(section, books) <= section.getBoundingClientRect().width + 0.5;
    };
    const cannotFitNotice = () => setNotice({
      message: `「${shelf.name}」は${rowCount}段では本が収まりません。本を別の棚や収集プールへ移すか、仕切り位置を調整してから段数を変更してください`,
      tone: "warning",
    });

    if (cells.some((cell) => {
      const assignedBooks = booksByCell.get(`${cell.row}:${cell.compartment}`) ?? [];
      return assignedBooks.length > 0 && !cellFits(cell, assignedBooks);
    })) {
      cannotFitNotice();
      return;
    }

    for (const book of booksToPlace) {
      const fittingCells = cells.filter((cell) => {
        const key = `${cell.row}:${cell.compartment}`;
        const assignedBooks = booksByCell.get(key) ?? [];
        return cellFits(cell, [...assignedBooks, book]);
      });
      if (fittingCells.length === 0) {
        cannotFitNotice();
        return;
      }

      const firstFittingCell = fittingCells[0];
      if (!firstFittingCell) {
        cannotFitNotice();
        return;
      }
      const target = fittingCells.reduce((least, cell) => {
        const leastCount = booksByCell.get(`${least.row}:${least.compartment}`)?.length ?? 0;
        const cellCount = booksByCell.get(`${cell.row}:${cell.compartment}`)?.length ?? 0;
        return cellCount < leastCount ? cell : least;
      }, firstFittingCell);
      const key = `${target.row}:${target.compartment}`;
      booksByCell.get(key)?.push(book);
      nextLocations[book.id] = target;
    }

    setBookLocationsByShelf((current) => ({ ...current, [shelfId]: nextLocations }));
    setRowCountByShelf((current) => ({ ...current, [shelfId]: rowCount }));
  };

  const shelfPanel = (isFullScreen: boolean, visibleShelves = shelves) => (
    <MyShelvesPanel
      shelves={visibleShelves}
      onDropBook={(shelfId, bookId, beforeBookId, location, displayedLocations) =>
        moveBookToShelf(shelfId, bookId, beforeBookId, location, displayedLocations)
      }
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      draggingBookId={draggingBookId}
      onCreateShelf={() => setCreateShelfOpen(true)}
      onBookClick={setSelectedBook}
      onDeleteShelf={(shelf) => setShelfToDelete(shelf)}
      rowCountByShelf={rowCountByShelf}
      onChangeRowCount={changeShelfRowCount}
      dividerPositionsByShelf={dividerPositionsByShelf}
      bookLocationsByShelf={bookLocationsByShelf}
      onAddDivider={addShelfDivider}
      onMoveDivider={moveShelfDivider}
      onRemoveDivider={removeShelfDivider}
      fullScreenShelfId={fullScreenShelfId}
      onToggleFullScreen={(shelfId) =>
        setFullScreenShelfId((current) => (current === shelfId ? null : shelfId))
      }
      fullScreen={isFullScreen}
      busy={isPending}
    />
  );

  // 凡例は、棚に置かれている本のカテゴリーだけを表示順に出す
  const placedCategories = new Set(shelves.flatMap((shelf) => shelf.books.map((book) => book.category)));
  const legendCategories = categories.filter((category) => placedCategories.has(category));

  return (
    <div className="-mx-4 -my-5 bg-[#f6f4ef] px-4 py-5 sm:-mx-6 sm:-my-7 sm:px-6 sm:py-7 lg:-mx-8 lg:px-8">
      <header className="mb-4 border-b border-[#ddd5c8] pb-5">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-[#294a3a] sm:text-3xl">本棚</h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-600">
            未配置の本をドラッグして棚に置きます。背表紙を押すと本の詳細が開きます。
          </p>
        </div>
      </header>

      {legendCategories.length > 0 && (
      <div className="mb-5 flex flex-wrap items-center gap-2 text-[10px] text-neutral-600">
        {legendCategories.map((category) => (
          <span key={category} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#ddd5c8] bg-[#fffdfa] px-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: getSpineColor(category) }}
              aria-hidden
            />
            {category}
          </span>
        ))}
      </div>
      )}
      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`fixed right-5 top-5 z-[70] flex w-[min(24rem,calc(100vw-2.5rem))] items-center gap-3 rounded-xl border bg-white/95 px-4 py-3 text-sm font-medium shadow-xl shadow-neutral-900/10 backdrop-blur ${
            notice.tone === "return"
              ? "border-orange-200 text-orange-950"
              : notice.tone === "delete" || notice.tone === "error"
                ? "border-red-200 text-red-900"
                : notice.tone === "warning"
                  ? "border-amber-200 text-amber-950"
                : "border-emerald-200 text-emerald-900"
          }`}
        >
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${notice.tone === "return" ? "bg-orange-100" : notice.tone === "delete" || notice.tone === "error" ? "bg-red-100" : notice.tone === "warning" ? "bg-amber-100" : "bg-emerald-100"}`}>
            {notice.tone === "return" ? (
              <RotateCcw className="h-4 w-4 text-orange-700" aria-hidden />
            ) : notice.tone === "delete" ? (
              <X className="h-4 w-4 text-red-700" aria-hidden />
            ) : notice.tone === "warning" ? (
              <AlertCircle className="h-4 w-4 text-amber-700" aria-hidden />
            ) : notice.tone === "error" ? (
              <AlertCircle className="h-4 w-4 text-red-700" aria-hidden />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden />
            )}
          </span>
          <span className="flex-1">{notice.message}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="通知を閉じる" className="rounded-[10px] border border-[#e4ddd2] p-1 text-neutral-500 hover:bg-[#f6f4ef] hover:text-[#294a3a]">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {fullScreenShelfId ? (
        <div
          ref={fullScreenRef}
          role="dialog"
          aria-modal="true"
          aria-label="本棚の全画面表示"
          tabIndex={-1}
          className="fixed inset-0 z-40 overflow-hidden bg-[#f6f4ef] p-3 sm:p-5"
        >
          {shelfPanel(true, shelves.filter((shelf) => shelf.id === fullScreenShelfId))}
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,0.58fr)_minmax(0,1.42fr)]">
          <BookPool
            books={poolBooks}
            shelves={shelves.map(({ id, name }) => ({ id, name }))}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDropBook={moveBookToPool}
            onQuickAdd={(bookId, shelfId) => moveBookToShelf(shelfId, bookId)}
            dropActive={draggingBookId !== null}
            draggingBookId={draggingBookId}
          />
          {shelfPanel(false)}
        </div>
      )}

      {selectedBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4"
          onClick={() => setSelectedBook(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="book-detail-title"
            className="w-full max-w-sm rounded-sm border border-[#e4ddd2] bg-[#fffdfa] p-5 shadow-xl"
            onClick={(event) => {
              event.stopPropagation();
              setMoveMenuOpen(false);
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold text-neutral-500">本の詳細</p>
                <h2 id="book-detail-title" className="mt-1 text-lg font-bold">{selectedBook.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                aria-label="閉じる"
                className="rounded-[10px] border border-[#e4ddd2] p-1 text-neutral-500 hover:bg-[#f6f4ef] hover:text-[#294a3a]"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-[5rem_1fr] gap-y-2 border-t border-neutral-200 pt-4 text-xs">
              <dt className="text-neutral-500">著者</dt><dd>{selectedBook.author}</dd>
              <dt className="text-neutral-500">カテゴリ</dt><dd>{selectedBook.category}</dd>
              {selectedBook.pageCount !== undefined && (
                <>
                  <dt className="text-neutral-500">ページ数</dt><dd>{selectedBook.pageCount}ページ</dd>
                </>
              )}
              <dt className="text-neutral-500">お宝度</dt><dd>{formatScore(selectedBook.score)}</dd>
            </dl>
            {shelves.some((shelf) => shelf.books.some((book) => book.id === selectedBook.id)) && (
              <div className="relative mt-5 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  aria-expanded={moveMenuOpen}
                  onClick={(event) => {
                    event.stopPropagation();
                    setMoveMenuOpen((open) => !open);
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#315944] bg-[#315944] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#264936]"
                >
                  棚移動
                </button>
                {moveMenuOpen && (
                  <div className="absolute left-0 top-full z-10 mt-2 min-w-44 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-xl">
                    {shelves.filter((shelf) => shelf.id !== shelves.find((item) => item.books.some((book) => book.id === selectedBook.id))?.id).map((shelf) => (
                      <button
                        key={shelf.id}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          moveBookToShelf(shelf.id, selectedBook.id);
                          setSelectedBook(null);
                          setMoveMenuOpen(false);
                        }}
                        className="block w-full rounded-[10px] px-3 py-2 text-left text-xs text-[#294a3a] hover:bg-[#f6f4ef]"
                      >
                        {shelf.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {createShelfOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-950/45 p-4" onClick={() => setCreateShelfOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="create-shelf-title" className="w-full max-w-sm rounded-sm border border-[#e4ddd2] bg-[#fffdfa] p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold text-neutral-500">マイ本棚</p>
                <h2 id="create-shelf-title" className="mt-1 text-lg font-bold">新しい棚を作成</h2>
              </div>
              <button type="button" onClick={() => setCreateShelfOpen(false)} aria-label="閉じる" className="rounded-[10px] border border-[#e4ddd2] p-1 text-neutral-500 hover:bg-[#f6f4ef] hover:text-[#294a3a]">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <label className="mt-5 block text-xs font-medium text-neutral-700">
              棚の名前
              <input autoFocus maxLength={30} value={newShelfName} onChange={(event) => setNewShelfName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createShelf(); }} placeholder="例：読み返したい本" className="mt-1.5 h-10 w-full rounded-[10px] border border-[#dedbd0] px-3 text-sm outline-none focus:border-[#315944] focus:ring-2 focus:ring-[#315944]/15" />
            </label>
            <fieldset className="mt-5">
              <legend className="text-xs font-medium text-neutral-700">棚の色</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SHELF_COLORS.map((color) => (
                  <button key={color.value} type="button" onClick={() => setNewShelfColor(color.value)} aria-label={color.label} aria-pressed={newShelfColor === color.value} className={`flex h-10 w-10 items-center justify-center rounded-[10px] border transition ${newShelfColor === color.value ? "border-[#315944] bg-[#f3f7f3] ring-2 ring-[#315944] ring-offset-2" : "border-[#dedbd0] bg-white hover:bg-[#f6f4ef]"}`}>
                    <span className={`h-6 w-6 rounded-full ${color.className}`} />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setCreateShelfOpen(false)} className="h-10 rounded-[10px] border border-[#dedbd0] bg-white px-4 text-xs font-semibold text-[#294a3a] hover:bg-[#f6f4ef]">キャンセル</button>
              <button type="button" onClick={createShelf} disabled={!newShelfName.trim() || isPending} className="h-10 rounded-[10px] border border-[#315944] bg-[#315944] px-4 text-xs font-semibold text-white hover:bg-[#264936] disabled:cursor-not-allowed disabled:opacity-40">棚を作成</button>
            </div>
          </section>
        </div>
      )}

      {shelfToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-950/45 p-4"
          onClick={() => setShelfToDelete(null)}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-shelf-title"
            aria-describedby="delete-shelf-description"
            className="w-full max-w-sm rounded-sm border border-[#e4ddd2] bg-[#fffdfa] p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-[10px] font-semibold text-neutral-500">マイ本棚</p>
            <h2 id="delete-shelf-title" className="mt-1 text-lg font-bold">棚を削除しますか？</h2>
            <p id="delete-shelf-description" className="mt-3 text-sm leading-relaxed text-neutral-600">
              「{shelfToDelete.name}」を削除します。
              {shelfToDelete.books.length > 0
                ? ` 棚の中の${shelfToDelete.books.length}冊は収集プールに戻ります。`
                : ""}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShelfToDelete(null)}
                className="h-10 rounded-[10px] border border-[#dedbd0] bg-white px-4 text-xs font-semibold text-[#294a3a] hover:bg-[#f6f4ef]"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => deleteShelf(shelfToDelete.id)}
                disabled={isPending}
                className="h-10 rounded-[10px] border border-rose-700 bg-rose-700 px-4 text-xs font-semibold text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                棚を削除
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
