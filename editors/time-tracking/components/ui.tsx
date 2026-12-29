import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { colorFor } from "../lib/colors.js";
import { useDraft } from "../lib/use-draft.js";

/** A person's first letter on a colour of their own. */
export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex flex-none items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: colorFor(name),
        fontSize: size * 0.42,
      }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Dot({ color }: { color: string }) {
  return (
    <span
      className="inline-block size-2.5 flex-none rounded-full"
      style={{ background: color }}
    />
  );
}

/** A project's name in its colour, as far as that can be read. */
export function ProjectName({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="truncate font-medium"
      style={{
        color: `color-mix(in srgb, ${color} 62%, var(--color-tt-text))`,
      }}
    >
      {name}
    </span>
  );
}

/** Narrows a list to what has the typed words. */
export function SearchField({
  label,
  value,
  onType,
}: {
  label: string;
  value: string;
  onType: (words: string) => void;
}) {
  return (
    <span className="relative inline-flex min-w-0">
      <Search
        size={16}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-tt-muted"
      />
      <input
        type="search"
        className="tt-input w-52 pl-9!"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onType(event.target.value)}
      />
    </span>
  );
}

export const hasWords = (words: string, ...texts: (string | undefined)[]) =>
  texts.join(" ").toLowerCase().includes(words.trim().toLowerCase());

export function PageHeader({
  title,
  children,
}: {
  title: string;
  /** What can be done on the page. */
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex min-h-9 flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="tt-card flex flex-col items-center gap-2 px-6 py-14 text-center text-tt-muted">
      <p className="text-base font-semibold text-tt-text">{title}</p>
      {children}
    </div>
  );
}

/** One of a few ways to see the same thing. */
export function Segments<K extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: readonly (readonly [key: K, name: string])[];
  value: K;
  onPick: (key: K) => void;
}) {
  return (
    <div className="tt-segments" role="group" aria-label={label}>
      {options.map(([key, name]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onPick(key)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** Moves a view one period back or on. */
export function Stepper({
  unit,
  onStep,
  children,
}: {
  /** What one step is, such as "week". */
  unit: string;
  onStep: (by: 1 | -1) => void;
  /** The period in sight. */
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <button
        type="button"
        className="tt-icon-btn"
        aria-label={`Previous ${unit}`}
        title={`Previous ${unit}`}
        onClick={() => onStep(-1)}
      >
        <ChevronLeft size={18} />
      </button>
      {children}
      <button
        type="button"
        className="tt-icon-btn"
        aria-label={`Next ${unit}`}
        title={`Next ${unit}`}
        onClick={() => onStep(1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/** Shows or hides what was archived; nothing when there is none. */
export function ArchivedSwitch({
  count,
  shown,
  onSwitch,
}: {
  count: number;
  shown: boolean;
  onSwitch: () => void;
}) {
  if (count === 0) return null;
  return (
    <button type="button" className="tt-link mt-3 text-sm" onClick={onSwitch}>
      {shown ? "Hide" : "Show"} {count} archived
    </button>
  );
}

/** A field that is saved when it is left: Enter does so, too, and Escape puts the old text back. */
export function DraftInput({
  value,
  onSave,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value"> & {
  value: string;
  onSave: Parameters<typeof useDraft>[1];
}) {
  const draft = useDraft(value, onSave);
  return (
    <input
      {...rest}
      value={draft.text}
      onChange={(event) => draft.type(event.target.value)}
      onBlur={(event) => draft.save(event.target.value)}
      onKeyDown={(event) => {
        // Leaving it saves what it holds by then.
        if (event.key === "Escape") event.currentTarget.value = value;
        if (event.key === "Enter" || event.key === "Escape")
          event.currentTarget.blur();
      }}
    />
  );
}

/** A text that is changed in place. */
export function InlineText({
  value,
  label,
  onSave,
  className = "",
  required = false,
  placeholder,
}: {
  value: string;
  /** What the text is, for a screen reader. */
  label: string;
  onSave: (value: string) => ReturnType<Parameters<typeof useDraft>[1]>;
  className?: string;
  /** An emptied text goes back to what it was. */
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <DraftInput
      aria-label={label}
      title={value || label}
      placeholder={placeholder}
      className={`tt-inline ${className}`}
      value={value}
      onSave={(next) => (required && !next ? undefined : onSave(next))}
    />
  );
}
