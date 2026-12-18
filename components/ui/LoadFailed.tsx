import { t } from "@/lib/i18n";
import PastelButton from "./PastelButton";

export default function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="py-12 text-center space-y-4">
      <p className="text-sm text-ink/70">{t.common.loadFailed}</p>
      <PastelButton variant="violet" onClick={onRetry}>
        {t.common.retry}
      </PastelButton>
    </div>
  );
}
