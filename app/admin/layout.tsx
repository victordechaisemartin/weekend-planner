"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminNav from "@/components/features/admin/AdminNav";
import { useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { HOME } from "@/lib/routes";
import { weekend } from "@/weekend.config";

// Hides the admin pages from guests. What guests can really change is decided
// by the database rules.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, isAdmin } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session && !isAdmin) router.replace(HOME);
  }, [session, isAdmin, router]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blush">
        <span className="text-4xl animate-spin inline-block" aria-hidden>
          {weekend.emoji}
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blush">
      <header className="sticky top-0 z-50 flex items-center justify-between gap-3 px-4 py-3 border-b border-ink/10 bg-blush">
        <span className="font-semibold text-sm text-ink">
          ⚙️ {t.admin.title} — {weekend.name}
        </span>
        <Link
          href={HOME}
          className="shrink-0 rounded-full bg-sun px-3 py-1.5 text-xs font-semibold text-ink border border-ink transition-colors active:scale-95"
        >
          {t.admin.back}
        </Link>
      </header>
      <AdminNav />
      <div className="max-w-2xl mx-auto px-4 py-6">{children}</div>
    </div>
  );
}
