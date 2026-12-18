"use client";

import { useState } from "react";
import ActivityForm from "@/components/features/planning/ActivityForm";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import { Switch } from "@/components/ui/form";
import LoadFailed from "@/components/ui/LoadFailed";
import ManageButtons from "@/components/ui/ManageButtons";
import { useChanges } from "@/components/ui/useChanges";
import { data, LAST_DAY, type Activity } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { dayName, t } from "@/lib/i18n";
import { daysToShow } from "@/lib/schedule";
import { useDays } from "@/lib/useDays";
import { weekend } from "@/weekend.config";

export default function AdminPlanningPage() {
  const planning = useLive(data.planning.get, data.planning.subscribe);
  const { busy, run, save, toast } = useChanges(planning.reload);
  // The form that is open: for an activity, or for a new one on a day
  const [open, setOpen] = useState<Activity | { day: number } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const close = () => setOpen(null);

  const activities = planning.value?.activities ?? [];
  const shown = daysToShow(activities, weekend.days);
  // One day more to choose from: the last brunch is often the day after.
  const days = useDays(Math.min(Math.max(shown, weekend.days + 1), LAST_DAY + 1));

  if (!planning.value) {
    return planning.failed ? (
      <LoadFailed onRetry={planning.reload} />
    ) : (
      <div aria-hidden className="h-48 animate-pulse rounded-3xl bg-ink/10" />
    );
  }

  const { visible } = planning.value;
  return (
    <div className="space-y-6">
      <Switch
        label={t.planning.show}
        hint={visible ? t.planning.isShown : t.planning.isHidden}
        checked={visible}
        onChange={(next) => {
          if (!busy) void run(() => data.planning.setVisible(next), next ? t.planning.shown : t.planning.hidden);
        }}
      />

      {days.slice(0, shown).map((day, i) => (
        <section key={day.date} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg text-ink">{dayName(day.date)}</h2>
            <button
              type="button"
              aria-label={t.planning.addOn(dayName(day.date))}
              onClick={() => setOpen({ day: i })}
              className="rounded-full border-3 border-ink bg-sun px-4 py-2 text-xs font-bold text-ink shadow-sticker"
            >
              {t.planning.add}
            </button>
          </div>
          <ul className="space-y-2">
            {activities
              .filter((a) => a.day === i)
              .map((a) => (
                <li key={a.id} className="space-y-3 rounded-sticker border-3 border-ink shadow-sticker bg-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1 text-sm text-ink">
                      {a.time && <p className="break-words font-bold">{a.time}</p>}
                      <p className="break-words">{a.name}</p>
                    </div>
                    <ManageButtons
                      edit={t.planning.edit(a.name)}
                      remove={t.planning.remove(a.name)}
                      onEdit={() => setOpen(a)}
                      onRemove={() => setRemoving(a.id)}
                    />
                  </div>
                  {removing === a.id && (
                    <ConfirmPanel
                      question={t.planning.confirmRemove(a.name)}
                      yes={t.planning.confirmYes}
                      busy={busy}
                      onYes={() => run(() => data.planning.remove(a.id), t.planning.removed)}
                      onCancel={() => setRemoving(null)}
                    />
                  )}
                </li>
              ))}
          </ul>
          {!activities.some((a) => a.day === i) && (
            <p className="text-sm text-ink/70">{t.planning.freeDay}</p>
          )}
        </section>
      ))}

      {open && (
        <ActivityForm
          activity={"id" in open ? open : undefined}
          day={open.day}
          days={days}
          onClose={close}
          onSave={(draft) =>
            "id" in open
              ? save(() => data.planning.update(open.id, draft), t.planning.updated, close)
              : save(() => data.planning.add(draft), t.planning.added, close)
          }
        />
      )}
      {toast}
    </div>
  );
}
