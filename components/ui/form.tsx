"use client";

import {
  useId,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

// Form pieces shared by the account and profile pages. The choices are real
// checkboxes and radio buttons under the surface, so they work with a keyboard
// and a screen reader.

const labelCls = "kicker block mb-2";
const hintCls = "normal-case font-medium tracking-normal text-ink/60";
// 16px keeps iPhones from zooming in on the field
const fieldCls = cn(
  "w-full bg-white border-3 border-ink rounded-2xl px-4 py-3 text-[16px] text-ink",
  "placeholder:text-ink/40 outline-none transition-shadow",
  "focus:shadow-btn"
);
const focusCls =
  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/60 has-[:focus-visible]:ring-offset-1";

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
        className={cn(fieldCls, className)}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-semibold text-tomato">
          {error}
        </p>
      )}
    </div>
  );
}

/** Several lines, with a count of the characters left to use */
export function TextArea({
  label,
  hint,
  value,
  maxLength,
  ...textarea
}: {
  label: string;
  hint?: string;
  value: string;
  maxLength: number;
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label} {hint && <span className={hintCls}>({hint})</span>}
      </label>
      <textarea
        id={id}
        rows={2}
        value={value}
        maxLength={maxLength}
        className={cn(fieldCls, "resize-none")}
        {...textarea}
      />
      <p className="mt-1 text-right text-xs text-ink/60" aria-hidden>
        {value.length} / {maxLength}
      </p>
    </div>
  );
}

/** One choice among a few, shown as pills */
export function RadioChips<T extends string>({
  label,
  hint,
  options,
  value,
  error,
  onChange,
}: {
  label: string;
  hint?: string;
  options: { value: T; label: string; style?: CSSProperties }[];
  value: T | null;
  error?: string;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className={labelCls}>
        {label} {hint && <span className={hintCls}>({hint})</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            style={o.style}
            className={cn(
              "relative cursor-pointer break-words rounded-full border-3 border-ink px-3.5 py-2 text-sm font-bold text-ink transition-[box-shadow,background-color]",
              focusCls,
              o.value === value ? "bg-sun shadow-btn" : "bg-white hover:shadow-btn"
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-tomato">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** The phone's own picker: better than buttons for a longer list */
export function SelectField({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={fieldCls}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Stepper({
  label,
  hint,
  value,
  min,
  max,
  fewer,
  more,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  /** What the − and + buttons do, for screen readers */
  fewer: string;
  more: string;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const button =
    "press h-11 w-11 rounded-full border-3 border-ink bg-white text-xl font-bold text-ink shadow-btn disabled:opacity-30 disabled:shadow-none";
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className={labelCls}>
        {label}
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={fewer}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={button}
        >
          −
        </button>
        <output className="w-8 text-center text-xl font-bold tabular-nums text-ink">
          {value}
        </output>
        <button
          type="button"
          aria-label={more}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={button}
        >
          +
        </button>
        {hint && <p className="flex-1 text-xs leading-snug text-ink/70">{hint}</p>}
      </div>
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
  color: "blush" | "cream";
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
                "cursor-pointer rounded-full border-3 border-ink px-3.5 py-2 text-center text-sm font-bold text-ink transition-[box-shadow,background-color]",
                focusCls,
                on
                  ? cn("shadow-btn", { blush: "bg-sun", cream: "bg-sun" }[color])
                  : "bg-white hover:shadow-btn"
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
      <div className="flex gap-1 rounded-full border-3 border-ink bg-white p-1">
        {levels.map((level, i) => (
          <label
            key={level}
            className={cn(
              "relative flex-1 cursor-pointer rounded-full py-2 text-center text-xs font-bold transition-colors",
              focusCls,
              value === i ? "bg-sun text-ink" : "text-ink/70 hover:bg-cream hover:text-ink"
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
    <div className="flex items-center justify-between gap-4 rounded-sticker border-3 border-ink bg-white px-4 py-3">
      <div>
        <p id={id} className="text-sm font-semibold text-ink">
          {label}
        </p>
        {hint && <p className="text-xs text-ink/60">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
          checked ? "bg-tomato" : "bg-ink/30"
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
      className="btn w-full bg-sun py-3 text-sm"
    >
      {children}
    </button>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-semibold text-tomato">
      {children}
    </p>
  );
}
