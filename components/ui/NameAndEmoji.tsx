import { t } from "@/lib/i18n";
import { TextField } from "./form";

/** Two fields side by side, for what is shown as an emoji with its name */
export default function NameAndEmoji({
  name,
  emoji,
  maxLength,
  example,
  exampleEmoji = "🌻",
  missing,
  onName,
  onEmoji,
}: {
  name: string;
  emoji: string;
  /** For the name */
  maxLength: number;
  example: string;
  exampleEmoji?: string;
  /** The form was sent without a name */
  missing: boolean;
  onName: (name: string) => void;
  onEmoji: (emoji: string) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <TextField
          label={t.scores.name}
          placeholder={example}
          maxLength={maxLength}
          autoComplete="off"
          value={name}
          onChange={(e) => onName(e.target.value)}
          error={missing ? t.scores.nameMissing : undefined}
        />
      </div>
      <div className="w-20 shrink-0">
        <TextField
          label={t.scores.emoji}
          placeholder={exampleEmoji}
          maxLength={8}
          autoComplete="off"
          value={emoji}
          onChange={(e) => onEmoji(e.target.value)}
          className="text-center"
        />
      </div>
    </div>
  );
}
