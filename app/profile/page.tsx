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
  const details = "text-xs font-semibold uppercase tracking-[0.2em] text-charcoal/60";

  return (
    <div className="min-h-screen bg-cream pb-10">
      <header className="space-y-1.5 px-6 pt-10 pb-5">
        <p className="text-xs font-extrabold uppercase tracking-widest text-charcoal/60">
          {t.profile.invited}
        </p>
        <EventTitle as="h1" className="text-3xl" />
        <p className={details}>
          {formatDate(event, locale)} · {formatTime(event, locale)}
        </p>
        <p className={details}>{weekend.place.name}</p>
      </header>

      <div className="px-4">
        <div className="space-y-5 rounded-3xl bg-white p-6 shadow-sm">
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
            <div className="h-96 animate-pulse rounded-2xl bg-pink/15" aria-hidden />
          )}

          {data.account && (
            <p className="pt-1 text-center">
              <button
                type="button"
                onClick={() => void data.account?.signOut()}
                className="text-sm text-charcoal/70 underline underline-offset-2"
              >
                {t.account.signOut}
              </button>
            </p>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className="block rounded-2xl bg-charcoal/10 py-3 text-center text-sm font-semibold text-charcoal transition-colors hover:bg-charcoal/15"
            >
              ⚙️ {t.profile.admin}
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
      <p className="break-words font-[family-name:var(--font-lilita)] text-2xl leading-snug text-charcoal">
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
        label={`😴 ${t.profile.snores}`}
        hint={t.profile.snoresHint}
        checked={draft.snores}
        onChange={(snores) => set({ snores })}
      />

      {weekend.dressCode && (
        <p className="rounded-2xl border border-pink/25 bg-pink/15 px-4 py-3.5 text-sm font-semibold leading-snug text-charcoal">
          {weekend.emoji} {weekend.dressCode}
        </p>
      )}

      <div className="space-y-2">
        <SubmitButton disabled={busy || !changed}>
          {busy ? t.profile.saving : `${t.profile.save} ${weekend.emoji}`}
        </SubmitButton>
        <p className="min-h-4 text-center text-xs text-charcoal/70" aria-live="polite">
          {changed && !busy && t.profile.unsaved}
        </p>
      </div>
    </form>
  );
}
