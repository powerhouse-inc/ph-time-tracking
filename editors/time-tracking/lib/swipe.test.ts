import { expect, it } from "vitest";
import { followFinger, type Side } from "./swipe.js";

/** Moves a finger through points `[x, y, ms]` and lists the swipes seen. */
function swipesOf(...points: [number, number, number][]): Side[] {
  const finger = followFinger();
  const [first, ...moves] = points;
  finger.start(...first!);
  return moves.flatMap((point) => {
    const move = finger.move(...point);
    return move?.swiped ? move.side : [];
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

it("ignores a tap that trembles and a finger that was held first", () => {
  expect(swipesOf([100, 300, 0], [106, 303, 40], [98, 299, 80])).toEqual([]);
  expect(swipesOf([100, 300, 0], [102, 300, 480], [220, 300, 560])).toEqual([]);
});

it("doesn't swipe when the finger goes back to where it came from", () => {
  expect(swipesOf([200, 300, 0], [230, 300, 30], [100, 300, 90])).toEqual([]);
});

it("keeps the touch from its first step sideways until it is lifted", () => {
  const finger = followFinger();
  finger.start(20, 300, 0);
  expect(finger.move(26, 302, 10)).toBeUndefined();
  expect(finger.move(44, 306, 20)).toEqual({ side: "right", swiped: false });
  expect(finger.move(120, 330, 40)).toEqual({ side: "right", swiped: true });
  expect(finger.move(200, 480, 60)).toEqual({ side: "right", swiped: false });
  finger.stop();
  expect(finger.move(260, 480, 80)).toBeUndefined();
});
