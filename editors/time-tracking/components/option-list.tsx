import { Check, Plus } from "lucide-react";
import { useId, useState } from "react";

export interface Option {
  key: string;
  name: string;
  color?: string;
  hint?: string;
}

/** Scrolls a list to the option the arrow keys are on. */
export const showOption = (listId: string, index: number) =>
  document
    .getElementById(`${listId}-${index}`)
    ?.scrollIntoView({ block: "nearest" });

/**
 * A list to pick from by typing: arrows move, Enter picks. Where `onCreate` is
 * given, a name that isn't in the list yet can be made on the spot.
 */
export function OptionList({
  label,
  options,
  chosen,
  onPick,
  onCreate,
}: {
  label: string;
  options: readonly Option[];
  chosen: readonly string[];
  onPick: (key: string) => void;
  onCreate?: (name: string) => void;
}) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const words = typed.trim().toLowerCase();
  const found = options.filter(({ name, hint = "" }) =>
    `${name} ${hint}`.toLowerCase().includes(words),
  );
  const isNew =
    !!onCreate &&
    !!words &&
    !options.some(({ name }) => name.toLowerCase() === words);
  const count = found.length + (isNew ? 1 : 0);
  const active = Math.min(at, count - 1);

  const pick = (index: number) => {
    const option = found[index];
    if (option) onPick(option.key);
    else if (isNew) onCreate(typed.trim());
    setTyped("");
    setAt(0);
  };

  const move = (index: number) => {
    setAt(index);
    showOption(id, index);
  };

  return (
    <div className="flex max-h-80 w-64 flex-col">
      <input
        autoFocus
        role="combobox"
        aria-expanded
        aria-controls={id}
        aria-activedescendant={count > 0 ? `${id}-${active}` : undefined}
        aria-label={label}
        placeholder={label}
        className="tt-input m-1 mb-1.5"
        value={typed}
        onChange={(event) => {
          setTyped(event.target.value);
          setAt(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") move(Math.min(active + 1, count - 1));
          else if (event.key === "ArrowUp") move(Math.max(active - 1, 0));
          else if (event.key === "Enter") {
            // Also with nothing to pick: the form around it isn't meant.
            if (count > 0) pick(active);
          } else return;
          event.preventDefault();
        }}
      />
      <ul id={id} role="listbox" aria-label={label} className="overflow-y-auto">
        {found.map(({ key, name, color, hint }, index) => (
          <li
            key={key}
            id={`${id}-${index}`}
            role="option"
            aria-selected={chosen.includes(key)}
            data-active={index === active}
            className="tt-option"
            onPointerMove={() => setAt(index)}
            onClick={() => pick(index)}
          >
            {color && (
              <span
                className="size-2.5 flex-none rounded-full"
                style={{ background: color }}
              />
            )}
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {hint && (
              <span className="max-w-24 truncate text-xs text-tt-muted">
                {hint}
              </span>
            )}
            {chosen.includes(key) && (
              <Check size={16} className="flex-none text-tt-accent" />
            )}
          </li>
        ))}
        {isNew && (
          <li
            id={`${id}-${found.length}`}
            role="option"
            aria-selected={false}
            data-active={active === found.length}
            className="tt-option text-tt-accent"
            onPointerMove={() => setAt(found.length)}
            onClick={() => pick(found.length)}
          >
            <Plus size={16} className="flex-none" />
            <span className="truncate">Create “{typed.trim()}”</span>
          </li>
        )}
        {count === 0 && (
          <li className="px-3 py-4 text-center text-xs text-tt-muted">
            {words ? "Nothing found" : "Nothing here yet"}
          </li>
        )}
      </ul>
    </div>
  );
}
