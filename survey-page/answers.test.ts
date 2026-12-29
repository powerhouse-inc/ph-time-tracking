import { describe, expect, it } from "vitest";
import type { SurveyQuestion } from "../editors/operations/lib/types.js";
import { cellName, fieldName, ratingSteps, readAnswers } from "./answers.js";
import { surveyPage } from "./page.js";

const question = (over: Partial<SurveyQuestion>): SurveyQuestion => ({
  id: "q",
  sectionId: "s",
  type: "SHORT_TEXT",
  title: "Question",
  helpText: null,
  required: false,
  options: [],
  ratingScale: null,
  columns: [],
  ...over,
});
const options = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
];
const form = (...pairs: [string, string][]) => new URLSearchParams(pairs);

describe("readAnswers", () => {
  it("takes only options the question has, and one for a single choice", () => {
    const sent = form(
      [fieldName("one"), "b"],
      [fieldName("one"), "a"],
      [fieldName("many"), "made-up"],
      [fieldName("many"), "b"],
      [fieldName("unknown"), "x"],
    );
    const { answers } = readAnswers(
      [
        question({ id: "one", type: "SINGLE_SELECT", options }),
        question({ id: "many", type: "MULTI_SELECT", options }),
      ],
      sent,
    );
    expect(answers.map((answer) => answer.optionIds)).toEqual([["a"], ["b"]]);
  });

  it("names a required question left empty, with only spaces, or out of range", () => {
    const { answers, missing } = readAnswers(
      [
        question({ id: "text", required: true }),
        question({
          id: "rate",
          required: true,
          type: "RATING",
          ratingScale: { min: 1, max: 5, minLabel: null, maxLabel: null },
        }),
        question({ id: "free" }),
      ],
      form([fieldName("text"), "   "], [fieldName("rate"), "9"]),
    );
    expect(answers).toEqual([]);
    expect([...missing]).toEqual(["text", "rate"]);
  });

  it("drops the empty rows of a table", () => {
    const { answers } = readAnswers(
      [
        question({
          type: "GRID",
          columns: [{ id: "c", label: "Name", type: "TEXT", options: [] }],
        }),
      ],
      form([cellName("q", 2, "c"), "Ada"]),
    );
    expect(answers[0].rows).toEqual([
      { cells: [{ columnId: "c", text: "Ada", optionId: null }] },
    ]);
  });
});

it("offers few steps however wide the scale is", () => {
  const steps = (min: number, max: number) =>
    ratingSteps({ ratingScale: { min, max, minLabel: null, maxLabel: null } });
  expect(steps(1, 5)).toEqual([1, 2, 3, 4, 5]);
  expect(steps(0, 1_000_000)).toHaveLength(11);
  expect(steps(5, 1)).toEqual([5]);
});

it("writes what people typed as text, never as HTML", () => {
  const page = surveyPage(
    {
      title: "<script>alert(1)</script>",
      description: '"><img src=x>',
      sections: [{ id: "s", title: "S", description: null }],
      questions: [question({ title: "<b>Name</b>" })],
    } as Parameters<typeof surveyPage>[0],
    { responseId: "r", sent: form([fieldName("q"), '"><svg>']) },
  );
  expect(page).not.toMatch(/<script|<img|<svg|<b>/);
  expect(page).toContain("&lt;b&gt;Name&lt;/b&gt;");
});
