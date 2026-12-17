"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Form pieces shared by the account and profile pages. The choices are real
// checkboxes and radio buttons under the surface, so they work with a keyboard
// and a screen reader.

const labelCls = "block text-[11px] font-extrabold uppercase tracking-[0.12em] text-charcoal/70 mb-2";
const hintCls = "normal-case font-medium tracking-normal text-charcoal/60";
const focusCls =
  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-charcoal/60 has-[:focus-visible]:ring-offset-1";

export function TextField({
  label,
  hint,
  error,
  className,
  ...input
}: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label} {hint && <span className={hintCls}>({hint})</span>}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        // 16px keeps iPhones from zooming in on the field
        className={cn(
          "w-full bg-gray-50 border border-charcoal/15 rounded-2xl px-4 py-3 text-[16px] text-charcoal",
          "placeholder:text-charcoal/40 outline-none transition-colors",
          "focus:border-pink focus:bg-white focus:ring-2 focus:ring-pink/40",
          className
        )}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-semibold text-berry">
          {error}
        </p>
      )}
    </div>
  );
}

export function Choices({
  label,
  hint,
  options,
  selected,
  onChange,
  color,
  columns = false,
}: {
  label: string;
  hint?: string;
  options: { key: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  color: "mint" | "lavender";
  columns?: boolean;
}) {
  return (
    <fieldset>
      <legend className={labelCls}>
        {label} {hint && <span className={hintCls}>({hint})</span>}
      </legend>
      <div className={columns ? "grid grid-cols-2 gap-2" : "flex flex-wrap gap-2"}>
        {options.map(({ key, label }) => {
          const on = selected.includes(key);
          return (
            <label
              key={key}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-2 text-center text-sm font-semibold text-charcoal transition-colors",
                focusCls,
                on
                  ? { mint: "bg-mint border-charcoal/40", lavender: "bg-lavender border-charcoal/40" }[color]
                  : "bg-white border-charcoal/20 text-charcoal/75 hover:border-charcoal/40"
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                onChange={() =>
                  onChange(on ? selected.filter((k) => k !== key) : [...selected, key])
                }
              />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function LevelBar<T extends number>({
  label,
  levels,
  value,
  onChange,
}: {
  label: string;
  /** Names of the levels, starting from 0 */
  levels: string[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className={labelCls}>{label}</legend>
      <div className="flex gap-0.5 rounded-2xl bg-gray-100 p-0.5">
        {levels.map((level, i) => (
          <label
            key={level}
            className={cn(
              "relative flex-1 cursor-pointer rounded-xl py-2 text-center text-xs font-semibold transition-colors",
              focusCls,
              value === i ? "bg-lavender text-charcoal shadow-sm" : "text-charcoal/65 hover:text-charcoal"
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === i}
              onChange={() => onChange(i as T)}
            />
            {level}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-charcoal/10 bg-white px-4 py-3 shadow-sm">
      <div>
        <p id={id} className="text-sm font-semibold text-charcoal">
          {label}
        </p>
        {hint && <p className="text-xs text-charcoal/60">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
          checked ? "bg-charcoal" : "bg-charcoal/30"
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] duration-200",
            checked ? "left-6" : "left-1"
          )}
        />
      </button>
    </div>
  );
}

export function SubmitButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full rounded-full bg-pink py-3 text-sm font-bold text-charcoal shadow-[0_4px_14px_0_rgba(244,167,185,0.45)] transition-all hover:brightness-105 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-semibold text-berry">
      {children}
    </p>
  );
}
