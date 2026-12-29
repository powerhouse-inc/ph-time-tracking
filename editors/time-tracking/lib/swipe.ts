import { useEffect, useRef } from "react";

export type Side = "left" | "right";

/** Movement up to here is a finger's tremble, in pixels. */
const SLOP = 10;
/** How far a finger goes sideways until it is a swipe, in pixels. */
const DISTANCE = 56;
/** A finger that rests this long first marks text, and doesn't swipe. */
const HELD_MS = 450;

/** Follows one finger, and tells a swipe from a scroll. As in Power Chat. */
export function followFinger() {
  let from: { x: number; y: number; at: number } | undefined;
  let side: Side | undefined;
  let done = false;
  const stop = () => {
    from = undefined;
    side = undefined;
    done = false;
  };
  return {
    start(x: number, y: number, at: number) {
      stop();
      from = { x, y, at };
    },
    /**
     * The side the finger goes to, from its first step sideways until it is
     * lifted, and once per touch that it `swiped` there.
     */
    move(
      x: number,
      y: number,
      at: number,
    ): { side: Side; swiped: boolean } | undefined {
      if (!from) return;
      const dx = x - from.x;
      if (!side) {
        const across = Math.abs(dx);
        const along = Math.abs(y - from.y);
        if (Math.max(across, along) <= SLOP) return;
        if (across <= along * 1.5 || at - from.at >= HELD_MS) {
          stop();
          return;
        }
        side = dx > 0 ? "right" : "left";
      }
      const swiped = !done && (side === "right" ? dx : -dx) >= DISTANCE;
      done ||= swiped;
      return { side, swiped };
    },
    stop,
  };
}

/** What lies over the page, or uses a sideways finger itself. */
const OWN_TOUCH =
  "dialog, [popover], [role=listbox], [role=menu], select, input[type=range]";

/** Whether a finger moving `to` a side scrolls `element`. */
function scrolls(element: Element, to: Side): boolean {
  const { scrollLeft, scrollWidth, clientWidth } = element;
  const room =
    to === "right" ? scrollLeft : scrollWidth - clientWidth - scrollLeft;
  return room >= 1 && /auto|scroll/.test(getComputedStyle(element).overflowX);
}

/** Whether something between `target` and `area` still scrolls `to` a side. */
function scrollsWithin(target: Element, area: Element, to: Side): boolean {
  for (
    let element: Element | null = target;
    element && element !== area;
    element = element.parentElement
  )
    if (scrolls(element, to)) return true;
  return false;
}

/**
 * What a finger's swipe does anywhere on an element, not only at the edge of
 * the screen: phones keep that for their own "back". A side without anything to
 * do stays the browser's.
 */
export function useSwipe(on: Partial<Record<Side, () => void>>) {
  const ref = useRef<HTMLDivElement>(null);
  const acts = useRef(on);
  useEffect(() => {
    acts.current = on;
  });
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    const finger = followFinger();
    const mine: Record<Side, boolean> = { left: false, right: false };
    const stop = new AbortController();
    const { signal } = stop;
    area.addEventListener(
      "touchstart",
      ({ touches, target, timeStamp }) => {
        finger.stop();
        const [touch] = touches;
        if (!touch || touches.length > 1 || !(target instanceof Element))
          return;
        // Zoomed in, a finger moves the page.
        if ((window.visualViewport?.scale ?? 1) > 1.01) return;
        if (target.closest(OWN_TOUCH)) return;
        for (const side of ["left", "right"] as const)
          mine[side] =
            !!acts.current[side] && !scrollsWithin(target, area, side);
        finger.start(touch.clientX, touch.clientY, timeStamp);
      },
      { signal, passive: true },
    );
    // Not passive: the browser has to stay out of a swipe, or it takes it for a
    // scroll that still glides, and the next tap only for its halt.
    area.addEventListener(
      "touchmove",
      (event) => {
        const [touch] = event.touches;
        const move =
          touch && finger.move(touch.clientX, touch.clientY, event.timeStamp);
        if (!move || !mine[move.side]) return;
        if (event.cancelable) event.preventDefault();
        if (move.swiped) acts.current[move.side]?.();
      },
      { signal, passive: false },
    );
    area.addEventListener("touchend", finger.stop, { signal });
    area.addEventListener("touchcancel", finger.stop, { signal });
    return () => stop.abort();
  }, []);
  return ref;
}
