import EventTitle from "@/components/ui/EventTitle";
import Mascot from "@/components/ui/Mascot";
import { t } from "@/lib/i18n";

/** Shown only when one of the two database keys is missing. */
export default function SetupPage() {
  return (
    <div className="min-h-screen bg-blush px-4 py-12">
      <div className="max-w-sm mx-auto space-y-6">
        <div className="flex flex-col items-center gap-2">
          <Mascot size={56} awake />
          <EventTitle className="font-display text-3xl text-ink text-center" />
        </div>
        <div className="sticker p-6 space-y-4 text-sm text-ink/80">
          <h1 className="font-display text-xl text-ink">{t.setup.title}</h1>
          <p>{t.setup.explain}</p>
          <p>{t.setup.real}</p>
          <ul className="space-y-1 font-mono text-xs break-all">
            <li>NEXT_PUBLIC_SUPABASE_URL</li>
            <li>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</li>
          </ul>
          <p>{t.setup.demo}</p>
          <p>{t.setup.restart}</p>
        </div>
      </div>
    </div>
  );
}
