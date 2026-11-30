"use client";

import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <main key={pathname} className="page-enter min-h-[60dvh]">{children}</main>;
}
