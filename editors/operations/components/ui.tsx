import type { ReactNode } from "react";
import { formatDurationShort } from "../lib/time.js";
import { Link } from "../nav.js";

/** A person's first letter on a colour of their own. */
export function Avatar({ seed, size = 28 }: { seed: string; size?: number }) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  const bg = `hsl(${h} 45% 40%)`;
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: bg,
        fontSize: size * 0.42,
      }}
    >
      {seed.slice(0, 1).toUpperCase()}
    </span>
  );
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-ops-good/15 text-ops-good",
  INVITED: "bg-ops-warn/15 text-ops-warn",
  ARCHIVED: "bg-ops-ink-600 text-ops-mist-400",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`ops-chip ${STATUS_STYLES[status] ?? STATUS_STYLES.ARCHIVED}`}
    >
      {status[0] + status.slice(1).toLowerCase()}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8!">
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold tracking-tight text-ops-mist-100 md:text-2xl!">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-ops-mist-400">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="ops-card flex flex-col items-center gap-2 px-6 py-16 text-center text-ops-mist-400">
      {children}
    </div>
  );
}

/** One number with its name; a link when there is a page behind it. */
export function Stat({
  label,
  value,
  hint,
  href,
  alert = false,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
  alert?: boolean;
}) {
  const content = (
    <>
      <span className="block text-xs text-ops-mist-300">{label}</span>
      <span className="mt-1 block text-xl font-bold break-words text-ops-mist-100 tabular-nums sm:text-2xl!">
        {value}
      </span>
      {hint && (
        <span
          className={`mt-0.5 block text-xs ${alert ? "font-semibold text-ops-bad" : "text-ops-mist-300"}`}
        >
          {hint}
        </span>
      )}
    </>
  );
  return href ? (
    <Link
      href={href}
      className="ops-card block min-w-0 p-4 hover:border-ops-ink-500!"
    >
      {content}
    </Link>
  ) : (
    <div className="ops-card min-w-0 p-4">{content}</div>
  );
}

/** Which part of a page is in sight. */
export function Tabs<K extends string>({
  label,
  tabs,
  value,
  onPick,
}: {
  label: string;
  tabs: readonly { key: K; label: string }[];
  value: K;
  onPick: (key: K) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="mb-5 flex gap-1 overflow-x-auto border-b border-ops-ink-600"
    >
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          aria-pressed={tab.key === value}
          onClick={() => onPick(tab.key)}
          className={`min-h-10 flex-none border-b-2 px-3 text-sm font-medium ${
            tab.key === value
              ? "border-ops-magenta text-ops-mist-100"
              : "border-transparent text-ops-mist-300 hover:text-ops-mist-100!"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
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

/** What a person logged since Monday. */
export function WeekTotal({ seconds }: { seconds: number }) {
  return (
    <div className="text-right">
      <div className="text-xs text-ops-mist-400">This week</div>
      <div className="text-lg font-semibold text-ops-mist-100 tabular-nums">
        {formatDurationShort(seconds)}
      </div>
    </div>
  );
}

/**
 * A text that is changed in place: Enter or leaving it saves, Escape puts the
 * old one back. It follows changes others make while nobody types in it.
 */
export function InlineText({
  value,
  label,
  onSave,
  className = "",
  required = false,
  ...rest
}: {
  value: string;
  /** What the text is, for a screen reader. */
  label: string;
  onSave: (value: string) => unknown;
  className?: string;
  /** An emptied text goes back to what it was. */
  required?: boolean;
  type?: "text" | "number";
  min?: number;
  placeholder?: string;
}) {
  return (
    <input
      {...rest}
      key={value}
      aria-label={label}
      title={label}
      defaultValue={value}
      className={`ops-inline ${className}`}
      onBlur={(event) => {
        const next = event.target.value.trim();
        if (next === value) return;
        if (required && !next) event.target.value = value;
        else void onSave(next);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          event.currentTarget.value = value;
          event.currentTarget.blur();
        }
      }}
    />
  );
}
