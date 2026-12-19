"use client";

import { cn } from "@/lib/utils";

/** Pill buttons that switch between the parts of a page */
export default function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  small = false,
}: {
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  small?: boolean;
}) {
  return (
    <div className="flex gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "min-w-0 flex-1 px-2",
            small ? "py-2 text-xs" : "py-2.5 text-sm",
            tab.value === value
              ? "btn bg-sun"
              : "btn-off"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
