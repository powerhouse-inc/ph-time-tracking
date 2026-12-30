import { useState } from "react";
import { isUnanswered } from "../data/access.js";

/**
 * The text of a field that is saved when it is left. What others change shows
 * while nobody types in it, and what was typed stays until it is saved; when
 * that is refused, the field shows again what is true. Without a connection
 * the text stays, and leaving the field once more saves it.
 */
export function useDraft(
  value: string,
  save: (text: string) => Promise<unknown> | undefined | void,
) {
  const [draft, setDraft] = useState<string>();
  return {
    text: draft ?? value,
    type: setDraft,
    drop: () => setDraft(undefined),
    save: (typed: string) => {
      const text = typed.trim();
      const saving = text === value ? undefined : save(text);
      if (!saving) return setDraft(undefined);
      setDraft(text);
      // Unless somebody types again by then.
      const done = () => setDraft((now) => (now === text ? undefined : now));
      void saving.then(done, (error: unknown) => {
        if (!isUnanswered(error)) done();
        // On to the shell, which says why.
        throw error;
      });
    },
  };
}

/** Empties a form's field once it is saved, unless the next one is typed there by then. */
export const emptied =
  <T>(saved: T, empty: T) =>
  (now: T): T =>
    now === saved ? empty : now;
