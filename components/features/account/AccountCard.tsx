"use client";

import type { ReactNode } from "react";
import EventTitle from "@/components/ui/EventTitle";
import { locale } from "@/lib/i18n";
import { formatDate } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

/** The frame around every sign-in and joining step. */
export default function AccountCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-cream pb-20">
      <div className="px-6 pt-10 pb-4">
        <EventTitle className="text-3xl" />
        <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-charcoal/60">
          {formatDate(weekend, locale)} · {weekend.place.name}
        </p>
      </div>
      <div className="px-4">
        <div className="space-y-5 rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="font-[family-name:var(--font-lilita)] text-2xl leading-tight text-charcoal">
            {title} {weekend.emoji}
          </h1>
          {intro && <p className="text-sm text-charcoal/75">{intro}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
