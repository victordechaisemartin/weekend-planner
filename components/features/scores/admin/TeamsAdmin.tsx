"use client";

import { useState } from "react";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import ManageButtons from "@/components/ui/ManageButtons";
import PastelButton from "@/components/ui/PastelButton";
import type { useChanges } from "@/components/ui/useChanges";
import { data, type Category, type Scores, type Team } from "@/lib/data";
import { t } from "@/lib/i18n";
import { TEAM_COLORS } from "@/lib/teams";
import { CategoryForm, TeamForm } from "./TeamForms";

type Changes = Pick<ReturnType<typeof useChanges>, "busy" | "run" | "save">;

export default function TeamsAdmin({ scores, changes }: { scores: Scores; changes: Changes }) {
  const { teams, categories, entries } = scores;
  const { busy, run, save } = changes;
  const [team, setTeam] = useState<Team | "new" | null>(null);
  const [category, setCategory] = useState<Category | "new" | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const isUsed = (id: string) => entries.some((e) => e.categoryId === id);
  const card = "sticker space-y-3 px-4 py-3";

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="px-1 font-bold text-ink">{t.scores.teams}</h2>
        <ul className="space-y-2">
          {teams.map((item) => (
            <li key={item.id} className={card}>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  style={{ background: TEAM_COLORS[item.color].bg }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-3 border-ink text-lg"
                >
                  {item.emoji}
                </span>
                <span className="min-w-0 flex-1 break-words text-sm font-bold text-ink">{item.name}</span>
                <ManageButtons
                  edit={t.scores.editTeam(item.name)}
                  remove={t.scores.removeTeam(item.name)}
                  onEdit={() => setTeam(item)}
                  onRemove={() => setRemoving(item.id)}
                />
              </div>
              {removing === item.id && (
                <ConfirmPanel
                  question={t.scores.confirmRemoveTeam(item.name)}
                  yes={t.scores.confirmDelete}
                  busy={busy}
                  onYes={() => run(() => data.teams.remove(item.id), t.scores.teamRemoved)}
                  onCancel={() => setRemoving(null)}
                />
              )}
            </li>
          ))}
        </ul>
        <PastelButton fullWidth onClick={() => setTeam("new")}>
          {t.scores.addTeam}
        </PastelButton>
      </section>

      <section className="space-y-3">
        <div className="px-1">
          <h2 className="font-bold text-ink">{t.scores.categories}</h2>
          <p className="text-sm text-ink/70">{t.scores.categoriesHint}</p>
        </div>
        <ul className="space-y-2">
          {categories.map((item) => (
            <li key={item.id} className={card}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1 break-words text-ink">
                  <p className="text-sm font-bold">
                    {item.emoji} {item.label}
                  </p>
                  <p className="text-xs text-ink/70">{item.presets.map(t.scores.points).join(" · ")}</p>
                </div>
                <ManageButtons
                  edit={t.scores.editCategory(item.label)}
                  remove={t.scores.removeCategory(item.label)}
                  onEdit={() => setCategory(item)}
                  onRemove={() => setRemoving(item.id)}
                />
              </div>
              {removing === item.id &&
                (isUsed(item.id) ? (
                  <p role="alert" className="text-sm font-semibold text-tomato">
                    {t.scores.categoryUsed(item.label)}
                  </p>
                ) : (
                  <ConfirmPanel
                    question={t.scores.confirmRemoveCategory(item.label)}
                    yes={t.scores.confirmDelete}
                    busy={busy}
                    onYes={() => run(() => data.categories.remove(item.id), t.scores.categoryRemoved)}
                    onCancel={() => setRemoving(null)}
                  />
                ))}
            </li>
          ))}
        </ul>
        <PastelButton fullWidth variant="lavender" onClick={() => setCategory("new")}>
          {t.scores.addCategory}
        </PastelButton>
      </section>

      {team && (
        <TeamForm
          item={team === "new" ? undefined : team}
          onClose={() => setTeam(null)}
          onSave={(draft) =>
            team === "new"
              ? save(() => data.teams.add(draft), t.scores.teamAdded, () => setTeam(null))
              : save(() => data.teams.update(team.id, draft), t.scores.teamUpdated, () => setTeam(null))
          }
        />
      )}
      {category && (
        <CategoryForm
          item={category === "new" ? undefined : category}
          onClose={() => setCategory(null)}
          onSave={(draft) =>
            category === "new"
              ? save(() => data.categories.add(draft), t.scores.categoryAdded, () => setCategory(null))
              : save(() => data.categories.update(category.id, draft), t.scores.categoryUpdated, () => setCategory(null))
          }
        />
      )}
    </div>
  );
}
