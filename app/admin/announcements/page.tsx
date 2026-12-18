"use client";

import { useState } from "react";
import LoadFailed from "@/components/ui/LoadFailed";
import { useToast } from "@/components/ui/Toast";
import { data, type Announcement, type AnnouncementDraft, type DinnerVote, DINNER_OPTIONS_MAX, DINNER_OPTIONS_MIN } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { explain, shortDateTime, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const EMPTY: AnnouncementDraft = { message: "", pinned: false };

const pill = "rounded-full px-3 py-1.5 text-xs font-semibold text-ink transition-colors";

export default function AdminAnnouncementsPage() {
  const news = useLive(data.news.list, data.news.subscribe);
  const dinnerVote = useLive(data.dinnerVote.get, data.dinnerVote.subscribe);
  const { toast, show } = useToast();
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  /** Runs a change, says how it went, and returns whether it worked. */
  async function run(change: () => Promise<void>, done: string): Promise<boolean> {
    setBusy(true);
    try {
      await change();
      show(done);
      return true;
    } catch (error) {
      show(explain(error));
      return false;
    } finally {
      await news.reload();
      setBusy(false);
    }
  }

  async function post() {
    // The text stays in the form when posting fails.
    if (await run(() => data.news.create(draft), t.adminNews.posted)) setDraft(EMPTY);
  }

  async function runVote(change: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await change();
      show(done);
    } catch (error) {
      show(explain(error));
    } finally {
      await dinnerVote.reload();
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void post();
        }}
        className="rounded-sticker border-2 border-ink bg-white p-4 space-y-3"
      >
        <label htmlFor="new-announcement" className="block font-bold text-sm text-ink">
          {t.adminNews.heading}
        </label>
        <MessageField
          id="new-announcement"
          value={draft.message}
          placeholder={t.adminNews.placeholder}
          onChange={(message) => setDraft({ ...draft, message })}
        />
        <PinToggle
          label={t.adminNews.pinThis}
          pinned={draft.pinned}
          onChange={(pinned) => setDraft({ ...draft, pinned })}
        />
        <button
          type="submit"
          disabled={busy || !draft.message.trim()}
          className="w-full rounded-full bg-sun border-2 border-ink py-3 text-sm font-bold text-ink transition-all active:scale-95 disabled:opacity-40"
        >
          {busy ? t.adminNews.posting : t.adminNews.post}
        </button>
      </form>

      <DinnerVoteAdmin
        vote={dinnerVote.value ?? null}
        busy={busy}
        onCreate={(draft) => runVote(() => data.dinnerVote.create(draft), t.dinnerVote.created)}
        onDelete={() => runVote(() => data.dinnerVote.remove(), t.dinnerVote.deleted)}
      />

      {news.value === null && !news.failed && (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-3xl animate-pulse bg-ink/10" />
          ))}
        </div>
      )}
      {news.value === null && news.failed && <LoadFailed onRetry={news.reload} />}

      {news.value?.length === 0 && (
        <div className="py-16 text-center space-y-1">
          <p className="text-base font-bold text-ink">{t.adminNews.empty}</p>
          <p className="text-sm text-ink/60">{t.adminNews.emptyHint}</p>
        </div>
      )}

      <ul className="space-y-3">
        {news.value?.map((a) => (
          <AnnouncementRow
            key={a.id}
            announcement={a}
            busy={busy}
            onUpdate={(change) => run(() => data.news.update(a.id, change), t.adminNews.updated)}
            onRemove={() => run(() => data.news.remove(a.id), t.adminNews.removed)}
          />
        ))}
      </ul>

      {toast}
    </div>
  );
}

function AnnouncementRow({
  announcement: a,
  busy,
  onUpdate,
  onRemove,
}: {
  announcement: Announcement;
  busy: boolean;
  onUpdate: (change: Partial<AnnouncementDraft>) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<AnnouncementDraft | null>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <li
      className={cn(
        "rounded-sticker border-2 border-ink bg-white p-4",
        a.pinned && "border-l-4 border-sun"
      )}
    >
      {draft ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onUpdate(draft)) setDraft(null);
          }}
          className="space-y-3"
        >
          <MessageField
            label={t.adminNews.editLabel}
            value={draft.message}
            onChange={(message) => setDraft({ ...draft, message })}
          />
          <PinToggle
            label={t.adminNews.pin}
            pinned={draft.pinned}
            onChange={(pinned) => setDraft({ ...draft, pinned })}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || !draft.message.trim()}
              className={cn(pill, "bg-sky disabled:opacity-40")}
            >
              {t.common.save}
            </button>
            <button type="button" onClick={() => setDraft(null)} className={cn(pill, "bg-ink/10")}>
              {t.common.cancel}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm mb-2 leading-snug text-ink line-clamp-2 break-words">
            {a.message}
          </p>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs text-ink/60">{shortDateTime(a.createdAt)}</span>
            <div className="flex gap-2">
              {confirming ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRemove}
                    className={cn(pill, "bg-tomato text-white font-bold")}
                  >
                    {t.adminNews.confirmRemove}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className={cn(pill, "bg-ink/10")}
                  >
                    {t.common.cancel}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={a.pinned}
                    onClick={() => onUpdate({ pinned: !a.pinned })}
                    className={cn(pill, a.pinned ? "bg-sun border border-ink" : "bg-ink/10")}
                  >
                    ★ {a.pinned ? t.adminNews.unpin : t.adminNews.pin}
                  </button>
                  <button
                    type="button"
                    aria-label={t.adminNews.edit}
                    onClick={() => setDraft({ message: a.message, pinned: a.pinned })}
                    className={cn(pill, "bg-ink/10")}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    aria-label={t.adminNews.remove}
                    onClick={() => setConfirming(true)}
                    className={cn(pill, "bg-ink/10")}
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </li>
  );
}

function DinnerVoteAdmin({
  vote,
  busy,
  onCreate,
  onDelete,
}: {
  vote: DinnerVote | null;
  busy: boolean;
  onCreate: (draft: { question: string; options: string[] }) => void;
  onDelete: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [confirming, setConfirming] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onCreate({ question, options: options.filter((o) => o.trim()) });
    setShowForm(false);
    setQuestion("");
    setOptions(["", ""]);
  }

  if (vote && !showForm) {
    return (
      <div className="rounded-sticker border-2 border-ink bg-white p-4 space-y-3">
        <p className="font-bold text-sm text-ink">{t.dinnerVote.chip}: {vote.question}</p>
        <ul className="space-y-1">
          {vote.options.map((o) => (
            <li key={o.id} className="flex justify-between text-sm text-ink/80">
              <span>{o.label}</span>
              <span className="font-semibold tabular-nums">{o.count}</span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 flex-wrap">
          {confirming ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => { onDelete(); setConfirming(false); }}
                className={cn(pill, "bg-tomato text-white font-bold")}
              >
                {t.dinnerVote.confirmDelete}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className={cn(pill, "bg-ink/10")}>
                {t.common.cancel}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={cn(pill, "bg-ink/10")}>
              ✕ {t.dinnerVote.deleteVote}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!showForm) {
    return (
      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="w-full rounded-full bg-violet/20 border border-ink px-4 py-2.5 text-center text-sm font-semibold text-ink"
      >
        {t.dinnerVote.adminCreate}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-sticker border-2 border-ink bg-white p-4 space-y-3">
      <label className="block font-bold text-sm text-ink">{t.dinnerVote.adminCreate}</label>
      <input
        type="text"
        required
        value={question}
        placeholder={t.dinnerVote.questionLabel}
        onChange={(e) => setQuestion(e.target.value)}
        className="w-full rounded-2xl border border-ink/20 bg-sky px-4 py-3 text-[16px] text-ink outline-none focus:border-sun focus:ring-2 focus:ring-sun/40"
      />
      <p className="text-xs font-semibold text-ink/60">{t.dinnerVote.optionsLabel}</p>
      {options.map((opt, i) => (
        <div key={i} className="flex gap-2">
          <input
            type="text"
            required
            value={opt}
            onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
            className="flex-1 rounded-2xl border border-ink/20 bg-sky px-4 py-2.5 text-[16px] text-ink outline-none focus:border-sun focus:ring-2 focus:ring-sun/40"
          />
          {options.length > DINNER_OPTIONS_MIN && (
            <button
              type="button"
              aria-label={t.dinnerVote.removeOption}
              onClick={() => setOptions(options.filter((_, j) => j !== i))}
              className={cn(pill, "bg-ink/10")}
            >
              ✕
            </button>
          )}
        </div>
      ))}
      {options.length < DINNER_OPTIONS_MAX && (
        <button
          type="button"
          onClick={() => setOptions([...options, ""])}
          className={cn(pill, "bg-ink/10")}
        >
          + {t.dinnerVote.addOption}
        </button>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy || !question.trim() || options.filter((o) => o.trim()).length < DINNER_OPTIONS_MIN}
          className="flex-1 rounded-full bg-sun border-2 border-ink py-3 text-sm font-bold text-ink transition-all active:scale-95 disabled:opacity-40"
        >
          {t.dinnerVote.save}
        </button>
        <button type="button" onClick={() => setShowForm(false)} className={cn(pill, "bg-ink/10")}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}

function MessageField({
  id,
  label,
  value,
  placeholder,
  onChange,
}: {
  id?: string;
  label?: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      id={id}
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      rows={4}
      // 16px keeps iPhones from zooming in on the field
      className="w-full resize-none rounded-2xl border border-ink/20 bg-sky px-4 py-3 text-[16px] text-ink outline-none transition-colors focus:border-sun focus:ring-2 focus:ring-sun/40"
    />
  );
}

function PinToggle({
  label,
  pinned,
  onChange,
}: {
  label: string;
  pinned: boolean;
  onChange: (pinned: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pinned}
      onClick={() => onChange(!pinned)}
      className={cn(
        "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink transition-colors",
        pinned ? "bg-sun border border-ink" : "bg-ink/10"
      )}
    >
      <span aria-hidden>📌</span>
      {label}
      <span
        aria-hidden
        className="ml-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-ink/40"
      >
        {pinned && <span className="h-2 w-2 rounded-full bg-ink" />}
      </span>
    </button>
  );
}
