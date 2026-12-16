// src/app/(dashboard)/dashboard/_components/dashboard/RecentBooksPanel.tsx
import { BookCard } from "@/components/common/BookCard";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { Panel } from "@/components/ui/Panel";

type RecentBook = {
  id: string;
  title: string;
  author: string;
  category: string;
  score: number;
};

export function RecentBooksPanel({ books }: { books: RecentBook[] }) {
  return (
    <Panel
      title="最近保存した本"
      description={`最近の${books.length}冊だけを表示。全冊の検索・閲覧は「本棚」へ。`}
      action={<ArrowLink href="/dashboard/bookshelf">本棚を開く</ArrowLink>}
      className="min-w-0"
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
    </Panel>
  );
}
