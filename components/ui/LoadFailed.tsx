import { t } from "@/lib/i18n";
import Button from "./Button";
import Starburst from "./Starburst";

export default function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="py-12 text-center space-y-4">
      <div className="flex justify-center">
        <Starburst size={48} fill="#F6C445" />
      </div>
      <p className="text-sm text-ink/70">{t.common.loadFailed}</p>
      <Button onClick={onRetry}>{t.common.retry}</Button>
    </div>
  );
}
