import Link from "next/link";
import type { ReactNode } from "react";

type ArrowLinkProps = { href: string; children: ReactNode };

export function ArrowLink({ href, children }: ArrowLinkProps) {
  return <Link href={href} className="text-xs font-semibold text-[#294a3a] underline underline-offset-4 hover:text-[#315944]">{children} →</Link>;
}
