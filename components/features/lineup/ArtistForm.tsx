"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, SubmitButton, Switch, TextField } from "@/components/ui/form";
import PhotoField from "@/components/ui/PhotoField";
import Sheet from "@/components/ui/Sheet";
import { ARTIST_MAX, type Artist, type ArtistDraft } from "@/lib/data";
import { t } from "@/lib/i18n";

export default function ArtistForm({
  artist,
  onSave,
  onClose,
}: {
  /** The artist to change, or nothing for a new one */
  artist?: Artist;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: ArtistDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [draft, setDraft] = useState<ArtistDraft>({
    name: artist?.name ?? "",
    alias: artist?.alias ?? "",
    style: artist?.style ?? "",
    revealed: artist?.revealed ?? false,
  });
  const [checked, setChecked] = useState(false);
  const set = (change: Partial<ArtistDraft>) => setDraft({ ...draft, ...change });

  async function save() {
    setChecked(true);
    if (draft.name.trim()) await onSave(draft);
  }

  return (
    <Sheet title={artist ? t.lineup.editTitle : t.lineup.newTitle} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <PhotoField
          label={t.lineup.photo}
          current={artist?.photo ?? null}
          photo={draft.photo}
          onChange={(photo) => set({ photo })}
        />
        <TextField
          label={t.lineup.name}
          placeholder={t.lineup.nameExample}
          maxLength={ARTIST_MAX}
          autoComplete="off"
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
          error={checked && !draft.name.trim() ? t.lineup.nameMissing : undefined}
        />
        <TextField
          label={t.lineup.alias}
          hint={t.lineup.optional}
          placeholder={t.lineup.aliasExample}
          maxLength={ARTIST_MAX}
          autoComplete="off"
          value={draft.alias}
          onChange={(e) => set({ alias: e.target.value })}
        />
        <TextField
          label={t.lineup.style}
          hint={t.lineup.optional}
          placeholder={t.lineup.styleExample}
          maxLength={ARTIST_MAX}
          autoComplete="off"
          value={draft.style}
          onChange={(e) => set({ style: e.target.value })}
        />
        <Switch
          label={t.lineup.revealNow}
          hint={t.lineup.revealHint}
          checked={draft.revealed}
          onChange={(revealed) => set({ revealed })}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.lineup.saving : t.lineup.save}</SubmitButton>
      </form>
    </Sheet>
  );
}
