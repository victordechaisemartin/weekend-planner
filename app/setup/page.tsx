import EventTitle from "@/components/ui/EventTitle";
import { t } from "@/lib/i18n";

/** Shown only when one of the two database keys is missing. */
export default function SetupPage() {
  return (
    <div className="min-h-screen bg-cream px-6 py-12 space-y-6">
      <EventTitle className="text-3xl" />
      <div className="bg-white rounded-3xl shadow-sm p-6 space-y-4 text-sm text-charcoal/80">
        <h1 className="text-xl font-bold text-charcoal">{t.setup.title}</h1>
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
  );
}
