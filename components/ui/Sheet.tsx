"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { t } from "@/lib/i18n";

/**
 * A form over the page: from the bottom on a phone, in the middle on a larger
 * screen. The browser's own dialog keeps the keyboard inside, closes with
 * Escape and gives the focus back.
 */
export default function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    const { overflow } = document.body.style;
    dialog?.showModal();
    document.body.style.overflow = "hidden"; // the page behind stays still
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // "!": a page that spaces its children would push this one out of place.
      className="!m-0 !mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-cream px-6 pb-8 pt-5 text-charcoal backdrop:bg-charcoal/50 sm:!m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label={t.common.close}
          onClick={onClose}
          className="h-10 w-10 shrink-0 rounded-full bg-charcoal/10 text-charcoal hover:bg-charcoal/15"
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}
