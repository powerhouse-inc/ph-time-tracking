import { expect, it } from "vitest";
import { followFinger, type Side } from "./swipe.js";

/** Moves a finger through points `[x, y, ms]` and lists the swipes seen. */
function swipesOf(...points: [number, number, number][]): Side[] {
  const finger = followFinger();
  const [first, ...moves] = points;
  finger.start(...first!);
  return moves.flatMap((point) => {
    const move = finger.move(...point);
    if (!move?.done) return [];
    finger.stop();
    return move.to;
  });
}

it("sees a swipe to either side, once per touch", () => {
  expect(swipesOf([20, 300, 0], [60, 304, 30], [120, 310, 60])).toEqual([
    "right",
  ]);
  expect(swipesOf([300, 300, 0], [260, 296, 30], [200, 290, 60])).toEqual([
    "left",
  ]);
  expect(
    swipesOf([20, 300, 0], [120, 300, 40], [220, 300, 80], [0, 300, 160]),
  ).toEqual(["right"]);
});

it("takes a slow swipe too, once it has begun", () => {
  expect(
    swipesOf([20, 300, 0], [40, 300, 200], [60, 300, 700], [90, 300, 1200]),
  ).toEqual(["right"]);
});

it("leaves scrolling alone, also when it drifts sideways later", () => {
  expect(swipesOf([100, 300, 0], [104, 260, 30], [240, 100, 90])).toEqual([]);
  expect(swipesOf([100, 300, 0], [130, 330, 30], [200, 400, 90])).toEqual([]);
});

it("knows a sideways finger from the first a phone's browser tells of it", () => {
  // Let pass, the browser's own scroll would eat the tap after the swipe.
  const finger = followFinger();
  finger.start(20, 300, 0);
  const right = { to: "right", done: false };
  expect(finger.move(29, 298, 16)).toEqual({ ...right, sure: true });
  // At a slant it isn't sure yet, and may still turn into a scroll.
  finger.start(20, 300, 0);
  expect(finger.move(29, 292, 16)).toEqual({ ...right, sure: false });
  expect(finger.move(31, 270, 32)).toBeNull();
  finger.start(20, 300, 0);
  expect(finger.move(22, 309, 16)).toBeNull();
});

it("ignores a tap that trembles and a finger that was held first", () => {
  expect(swipesOf([100, 300, 0], [106, 303, 40], [98, 299, 80])).toEqual([]);
  expect(swipesOf([100, 300, 0], [102, 300, 480], [220, 300, 560])).toEqual([]);
});

it("counts a finger that turns round for the side it ends up on", () => {
  expect(swipesOf([200, 300, 0], [230, 300, 30], [100, 300, 90])).toEqual([
    "left",
  ]);
});

it("says where the finger goes from its first step sideways", () => {
  const finger = followFinger();
  finger.start(20, 300, 0);
  expect(finger.move(26, 302, 10)).toBeNull();
  expect(finger.move(44, 306, 20)).toEqual({
    to: "right",
    sure: true,
    done: false,
  });
  expect(finger.move(120, 330, 40)).toEqual({
    to: "right",
    sure: true,
    done: true,
  });
  finger.stop();
  expect(finger.move(260, 480, 80)).toBeNull();
});
