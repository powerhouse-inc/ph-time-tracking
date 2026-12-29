import { useId, type ReactNode } from "react";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="ops-label">{label}</span>
      {children}
      {hint && <span className="text-xs text-ops-mist-300">{hint}</span>}
    </label>
  );
}

/**
 * A labelled value that saves when it is left, and only when it changed. It
 * follows changes others make while nobody types in it.
 */
export function SavedField({
  label,
  value,
  onSave,
  type = "text",
  multiline = false,
  disabled = false,
  required = false,
  suggestions,
  hint,
  placeholder,
}: {
  label: string;
  value: string;
  onSave: (value: string) => unknown;
  type?: "text" | "email" | "tel" | "url" | "number" | "date";
  multiline?: boolean;
  disabled?: boolean;
  /** An emptied field goes back to what it was. */
  required?: boolean;
  suggestions?: string[];
  hint?: ReactNode;
  placeholder?: string;
}) {
  const list = useId();
  const save = (field: HTMLInputElement | HTMLTextAreaElement) => {
    const next = field.value.trim();
    if (next === value.trim()) return;
    if ((required && !next) || !field.validity.valid) field.value = value;
    else void onSave(next);
  };
  return (
    <Field label={label} hint={hint}>
      {multiline ? (
        <textarea
          key={value}
          className="ops-input min-h-20 w-full resize-y"
          defaultValue={value}
          disabled={disabled}
          placeholder={placeholder}
          onBlur={(event) => save(event.target)}
        />
      ) : (
        <input
          key={value}
          className="ops-input w-full"
          type={type}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? "any" : undefined}
          defaultValue={value}
          disabled={disabled}
          placeholder={placeholder}
          list={suggestions ? list : undefined}
          onBlur={(event) => save(event.target)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      )}
      {suggestions && (
        <datalist id={list}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </Field>
  );
}

interface Choice<K extends string> {
  key: K;
  label: string;
  color: string;
}

/** A status: its colour as a dot beside its name, so the name stays easy to read. */
export function StatusChip({ label, color }: { label: string; color: string }) {
  return (
    <span className="ops-chip gap-1.5 bg-ops-ink-700 text-ops-mist-200">
      <span
        className="size-2 flex-none rounded-full"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}

/** One choice of a few, all in sight. */
export function ChipPicker<K extends string>({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: readonly Choice<K>[];
  value: K;
  onPick: (key: K) => unknown;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <span className="ops-label">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={option.key === value}
            className={`ops-chip min-h-7 gap-1.5 border ${
              option.key === value
                ? "border-ops-mist-300 bg-ops-ink-700 font-semibold text-ops-mist-100"
                : "border-ops-ink-600 text-ops-mist-300 hover:border-ops-ink-500!"
            }`}
            onClick={() => {
              if (option.key !== value) void onPick(option.key);
            }}
          >
            <span
              className="size-2 flex-none rounded-full"
              style={{ background: option.color }}
            />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
