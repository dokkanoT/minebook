import { BookCover } from "./BookCover";

type BookCardProps = {
  title: string;
  author: string;
  category: string;
  /** お宝度。店頭価格を入れていない本は null（「—」と表示） */
  score: number | null;
  /** 書影の URL。ない本は null */
  coverUrl: string | null;
};

export function BookCard({ title, author, category, score, coverUrl }: BookCardProps) {
  return (
    <article className="min-w-0">
      <div className="flex aspect-[4/3] items-center justify-center rounded-[5px] bg-[#f6f4ef]">
        <BookCover coverUrl={coverUrl} sizes="140px" className="h-[86%]" />
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm font-bold" title={title}>
        {title}
      </h3>
      <p className="mt-1 truncate text-xs text-neutral-600">{author}</p>
      <p className="mt-1 flex items-center justify-between gap-2 text-xs text-neutral-600">
        <span className="truncate">{category}</span>
        <span className="shrink-0 font-bold text-neutral-900">お宝度 {score ?? "—"}</span>
      </p>
    </article>
  );
}
