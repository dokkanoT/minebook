// src/app/(dashboard)/dashboard/_components/dashboard/RecentBooksPanel.tsx
import { BookCard } from "@/components/common/BookCard";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { Panel } from "@/components/ui/Panel";

type RecentBook = {
  id: string;
  title: string;
  author: string;
  category: string;
  /** 店頭価格を入れていない本は null */
  score: number | null;
};

export function RecentBooksPanel({ books }: { books: RecentBook[] }) {
  return (
    <Panel
      title="最近保存した本"
      description="新しく保存した順に表示。全冊の検索・閲覧は「本棚」へ。"
      action={<ArrowLink href="/dashboard/bookshelf">本棚を開く</ArrowLink>}
    >
      {books.length === 0 ? (
        <p className="py-6 text-center text-xs text-neutral-500">保存した本はまだありません。</p>
      ) : (
        <div className="grid grid-cols-5 gap-4">
          {books.map((book) => (
            <BookCard
              key={book.id}
              title={book.title}
              author={book.author}
              category={book.category}
              score={book.score}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
