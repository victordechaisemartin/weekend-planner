"use client";

import { useState } from "react";
import { explain } from "@/lib/i18n";
import { useToast } from "./Toast";

/**
 * For pages where people change shared lists: runs one change at a time, says
 * how it went, then loads the lists again. Render {toast} once on the page.
 */
export function useChanges(reload: () => Promise<unknown>) {
  const { toast, show } = useToast();
  const [busy, setBusy] = useState(false);

  /** For buttons: an error is shown to the visitor. */
  async function run(change: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await change();
      show(done);
    } catch (error) {
      show(explain(error));
    } finally {
      await reload();
      setBusy(false);
    }
  }

  /** For forms: an error goes back to the form, which stays open. */
  async function save(change: () => Promise<void>, done: string, close: () => void) {
    await change();
    close();
    show(done);
    await reload();
  }

  return { busy, run, save, toast };
}
