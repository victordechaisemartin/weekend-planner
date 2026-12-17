"use client";

import { useState } from "react";
import LoadFailed from "@/components/ui/LoadFailed";
import { useToast } from "@/components/ui/Toast";
import { data, type Announcement, type AnnouncementDraft } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { explain, shortDateTime, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const EMPTY: AnnouncementDraft = { message: "", pinned: false };

const pill = "rounded-full px-3 py-1.5 text-xs font-semibold text-charcoal transition-colors";

export default function AdminAnnouncementsPage() {
  const news = useLive(data.news.list, data.news.subscribe);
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

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void post();
        }}
        className="rounded-3xl bg-white p-4 shadow-sm space-y-3"
      >
        <label htmlFor="new-announcement" className="block font-bold text-sm text-charcoal">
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
          className="w-full rounded-full bg-pink py-3 text-sm font-bold text-charcoal shadow-md transition-all active:scale-95 disabled:opacity-40"
        >
          {busy ? t.adminNews.posting : t.adminNews.post}
        </button>
      </form>

      {news.value === null && !news.failed && (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-3xl animate-pulse bg-pink/20" />
          ))}
        </div>
      )}
      {news.value === null && news.failed && <LoadFailed onRetry={news.reload} />}

      {news.value?.length === 0 && (
        <div className="py-16 text-center space-y-1">
          <p className="text-base font-bold text-charcoal">{t.adminNews.empty}</p>
          <p className="text-sm text-charcoal/60">{t.adminNews.emptyHint}</p>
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
        "rounded-3xl bg-white p-4 shadow-sm",
        a.pinned && "border-l-4 border-pink"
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
              className={cn(pill, "bg-mint disabled:opacity-40")}
            >
              {t.common.save}
            </button>
            <button type="button" onClick={() => setDraft(null)} className={cn(pill, "bg-pink/15")}>
              {t.common.cancel}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm mb-2 leading-snug text-charcoal line-clamp-2 break-words">
            {a.message}
          </p>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs text-charcoal/60">{shortDateTime(a.createdAt)}</span>
            <div className="flex gap-2">
              {confirming ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRemove}
                    className={cn(pill, "bg-pink font-bold")}
                  >
                    {t.adminNews.confirmRemove}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className={cn(pill, "bg-charcoal/10")}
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
                    className={cn(pill, a.pinned ? "bg-pink" : "bg-charcoal/10")}
                  >
                    📌 {a.pinned ? t.adminNews.unpin : t.adminNews.pin}
                  </button>
                  <button
                    type="button"
                    aria-label={t.adminNews.edit}
                    onClick={() => setDraft({ message: a.message, pinned: a.pinned })}
                    className={cn(pill, "bg-charcoal/10")}
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    aria-label={t.adminNews.remove}
                    onClick={() => setConfirming(true)}
                    className={cn(pill, "bg-charcoal/10")}
                  >
                    🗑️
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
      className="w-full resize-none rounded-2xl border border-charcoal/10 bg-cream px-4 py-3 text-[16px] text-charcoal outline-none transition-colors focus:border-pink focus:ring-2 focus:ring-pink/40"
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
        "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-charcoal transition-colors",
        pinned ? "bg-pink" : "bg-charcoal/10"
      )}
    >
      <span aria-hidden>📌</span>
      {label}
      <span
        aria-hidden
        className="ml-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-charcoal/40"
      >
        {pinned && <span className="h-2 w-2 rounded-full bg-charcoal" />}
      </span>
    </button>
  );
}
