"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";
import { isReady } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { weekend } from "@/weekend.config";

const TABS = [
  { label: t.admin.dashboard, href: "/admin/dashboard" },
  { label: t.admin.news, href: "/admin/announcements" },
  { label: t.admin.guests, href: "/admin/guests" },
  { label: t.admin.presence, href: "/admin/presence" },
  ...(weekend.lineup ? [{ label: weekend.lineup.title, href: "/admin/lineup" }] : []),
  { label: t.admin.planning, href: "/admin/planning" },
  { label: t.admin.scores, href: "/admin/scores" },
];

const tabCls = "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors";

export default function AdminNav() {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);

  // The tabs are wider than a phone: bring the current one into view.
  useEffect(() => {
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname]);

  return (
    <nav ref={nav} aria-label={t.admin.label} className="relative overflow-x-auto border-b border-charcoal/10 bg-cream">
      <div className="flex gap-1 px-4 py-2 min-w-max">
        {TABS.map(({ href, label }) => {
          if (!isReady(href)) {
            return (
              <span key={href} title={t.common.comingSoon} className={cn(tabCls, "text-charcoal/35")}>
                {label}
                <span className="sr-only"> ({t.common.comingSoon})</span>
              </span>
            );
          }
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                tabCls,
                active ? "bg-pink text-charcoal" : "text-charcoal/60 hover:text-charcoal"
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
