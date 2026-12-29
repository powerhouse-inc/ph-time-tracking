import { useRef, type MouseEvent, type PointerEvent } from "react";

/**
 * Closes what lies over the page by a click beside it: a whole click, or
 * letting go would press what is under it. One that began inside, such as
 * marking text, doesn't count.
 */
export function useBackdrop(onClose: () => void) {
  const began = useRef(false);
  return {
    onPointerDown: ({ target, currentTarget }: PointerEvent) => {
      began.current = target === currentTarget;
    },
    onClick: ({ target, currentTarget }: MouseEvent) => {
      if (began.current && target === currentTarget) onClose();
    },
  };
}
