"use client";

import { useState } from "react";
import Link from "next/link";
import EventTitle from "@/components/ui/EventTitle";
import { Choices, LevelBar, SubmitButton, Switch, TextField } from "@/components/ui/form";
import LoadFailed from "@/components/ui/LoadFailed";
import { useToast } from "@/components/ui/Toast";
import { data, NAME_MAX, type Profile } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { DIETS } from "@/lib/diets";
import { explain, locale, moments, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate, formatTime } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

export default function ProfilePage() {
  const { session, isAdmin } = useSession();
  const profile = useLive(data.profile.get, data.profile.subscribe);
  const { toast, show } = useToast();
  const event = { ...weekend, startsAt: useEventStart() };

  async function save(next: Profile) {
    try {
      await data.profile.save(next);
      show(t.profile.saved);
    } catch (error) {
      show(explain(error));
    }
    await profile.reload();
  }

  const guestId = session?.status === "ready" ? session.guest.id : null;

  return (
    <div className="min-h-screen bg-sky pb-10">
      <div className="max-w-sm mx-auto px-4 pt-10 pb-6 flex flex-col items-center gap-2">
        <EventTitle as="h1" className="font-display text-3xl text-ink text-center" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">
          {formatDate(event, locale)} · {formatTime(event, locale)} · {weekend.place.name}
        </p>
      </div>

      <div className="max-w-sm mx-auto px-4">
        <div className="sticker p-6 space-y-5">
          {profile.value && guestId ? (
            // A new key starts the form again when the saved answers change
            // elsewhere: another tab, another guest or a reset of the demo.
            <ProfileForm
              key={guestId + JSON.stringify(profile.value)}
              saved={profile.value}
              onSave={save}
            />
          ) : profile.failed ? (
            <LoadFailed onRetry={profile.reload} />
          ) : (
            <div className="h-96 animate-pulse rounded-sticker bg-sky/50" aria-hidden />
          )}

          {data.account && (
            <p className="pt-1 text-center">
              <button
                type="button"
                onClick={() => void data.account?.signOut()}
                className="text-sm text-ink/70 underline underline-offset-2"
              >
                {t.account.signOut}
              </button>
            </p>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className="block rounded-sticker border-3 border-ink bg-ink/10 py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-ink/15"
            >
              {t.profile.admin}
            </Link>
          )}
        </div>
      </div>
      {toast}
    </div>
  );
}

function ProfileForm({
  saved,
  onSave,
}: {
  saved: Profile;
  onSave: (profile: Profile) => Promise<void>;
}) {
  // Answers about moments that left the settings file are dropped on save.
  const [draft, setDraft] = useState<Profile>(() => ({
    ...saved,
    moments: saved.moments.filter((key) => moments.some((m) => m.key === key)),
  }));
  const [busy, setBusy] = useState(false);
  const [nameMissing, setNameMissing] = useState(false);

  const set = (change: Partial<Profile>) => setDraft({ ...draft, ...change });
  const same = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
  const changed =
    draft.name.trim() !== saved.name ||
    draft.beer !== saved.beer ||
    draft.wine !== saved.wine ||
    draft.spirits !== saved.spirits ||
    draft.snores !== saved.snores ||
    !same(draft.diets, saved.diets) ||
    !same(draft.moments, saved.moments);

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!draft.name.trim()) return setNameMissing(true);
        setBusy(true);
        await onSave(draft);
        setBusy(false);
      }}
      className="space-y-5"
    >
      <p className="break-words font-display text-2xl leading-snug text-ink">
        {t.profile.hello(draft.name.trim())} {weekend.emoji}
      </p>

      <TextField
        label={t.profile.name}
        placeholder={t.profile.namePlaceholder}
        autoComplete="nickname"
        maxLength={NAME_MAX}
        value={draft.name}
        onChange={(e) => {
          set({ name: e.target.value });
          setNameMissing(false);
        }}
        error={nameMissing ? t.profile.nameMissing : undefined}
      />

      <Choices
        label={t.profile.diets}
        hint={t.profile.optional}
        color="mint"
        options={DIETS.map(({ key, emoji }) => ({ key, label: `${emoji} ${t.diets[key]}` }))}
        selected={draft.diets}
        onChange={(diets) => set({ diets })}
      />

      <LevelBar label={t.profile.beer} levels={t.profile.levels} value={draft.beer} onChange={(beer) => set({ beer })} />
      <LevelBar label={t.profile.wine} levels={t.profile.levels} value={draft.wine} onChange={(wine) => set({ wine })} />
      <LevelBar label={t.profile.spirits} levels={t.profile.levels} value={draft.spirits} onChange={(spirits) => set({ spirits })} />

      <Choices
        label={t.profile.moments}
        hint={t.profile.momentsHint}
        color="lavender"
        columns
        options={moments.map(({ key, label }) => ({ key, label }))}
        selected={draft.moments}
        onChange={(chosen) => set({ moments: chosen })}
      />

      <Switch
        label={t.profile.snores}
        hint={t.profile.snoresHint}
        checked={draft.snores}
        onChange={(snores) => set({ snores })}
      />

      {weekend.dressCode && (
        <p className="rounded-sticker border-3 border-ink/20 bg-sun/20 px-4 py-3.5 text-sm font-semibold leading-snug text-ink">
          {weekend.emoji} {weekend.dressCode}
        </p>
      )}

      <div className="space-y-2">
        <SubmitButton disabled={busy || !changed}>
          {busy ? t.profile.saving : `${t.profile.save} ${weekend.emoji}`}
        </SubmitButton>
        <p className="min-h-4 text-center text-xs text-ink/70" aria-live="polite">
          {changed && !busy && t.profile.unsaved}
        </p>
      </div>
    </form>
  );
}
