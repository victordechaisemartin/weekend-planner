import { t } from "@/lib/i18n";
import PastelButton from "./PastelButton";

/** Asks before something that cannot be undone. */
export default function ConfirmPanel({
  question,
  yes,
  busy,
  onYes,
  onCancel,
}: {
  question: string;
  yes: string;
  busy: boolean;
  onYes: () => void;
  onCancel: () => void;
}) {
  return (
    <div role="alertdialog" aria-label={question} className="space-y-3 rounded-2xl border border-pink/40 bg-pink/15 p-4">
      <p className="text-sm font-semibold leading-snug text-charcoal">{question}</p>
      <div className="flex flex-wrap gap-2">
        <PastelButton autoFocus disabled={busy} onClick={onYes} className="px-4 py-2 text-xs text-charcoal">
          {yes}
        </PastelButton>
        <PastelButton variant="lavender" disabled={busy} onClick={onCancel} className="px-4 py-2 text-xs">
          {t.common.cancel}
        </PastelButton>
      </div>
    </div>
  );
}
