"use client";

import Image from "next/image";
import { useState } from "react";

type BookCoverProps = {
  /** 書影の URL。登録されていない本は null */
  coverUrl: string | null;
  /** next/image の sizes。表示する幅の目安 */
  sizes: string;
  /** 大きさ（高さか幅）を指定するクラス。縦横比は 2:3 で固定 */
  className?: string;
};

// 書影。URL がない本と、画像を読み込めなかった本は「書影」と書いた枠を出す。
// タイトルは必ず横に並べて表示するので、画像は読み上げない（alt は空）
export function BookCover({ coverUrl, sizes, className = "" }: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!coverUrl || failedUrl === coverUrl) {
    return (
      <div
        aria-hidden
        className={`flex aspect-[2/3] items-center justify-center border border-[#e4ddd2] bg-white text-[10px] text-neutral-500 ${className}`}
      >
        書影
      </div>
    );
  }

  return (
    <div className={`relative aspect-[2/3] overflow-hidden shadow-md ring-1 ring-black/10 ${className}`}>
      <Image
        src={coverUrl}
        alt=""
        fill
        sizes={sizes}
        unoptimized
        onError={() => setFailedUrl(coverUrl)}
        className="object-cover"
      />
    </div>
  );
}
