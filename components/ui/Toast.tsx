"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** `const { toast, show } = useToast()`, then render {toast} once on the page. */
export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(""), 3000);
  }, []);

  const toast = (
    <div role="status" className="fixed inset-x-4 bottom-20 z-[60] flex justify-center pointer-events-none">
      {message && (
        <p className="rounded-full bg-ink px-5 py-2.5 text-center text-sm font-bold text-white shadow-sticker">
          {message}
        </p>
      )}
    </div>
  );
  return { toast, show };
}
