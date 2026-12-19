"use client";

import type { ReactNode } from "react";
import EventTitle from "@/components/ui/EventTitle";
import Mascot from "@/components/ui/Mascot";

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
    <div className="min-h-screen bg-blush pb-20">
      <div className="max-w-sm mx-auto px-4 pt-10 pb-6 flex flex-col items-center gap-2">
        <Mascot size={56} awake />
        <EventTitle className="font-display text-3xl text-ink text-center" />
      </div>
      <div className="max-w-sm mx-auto px-4">
        <div className="sticker p-6 space-y-5">
          <h1 className="font-display text-2xl leading-tight text-ink">
            {title}
          </h1>
          {intro && <p className="text-sm text-ink/75">{intro}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
