"use client";

import { useState, type FormEvent } from "react";
import { explain } from "@/lib/i18n";

/** Runs what a form does, one at a time, and keeps the sentence to show if it fails. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = (action: () => Promise<void>) => async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, setError, onSubmit };
}
