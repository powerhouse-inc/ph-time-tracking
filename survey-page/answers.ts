import type {
  SurveyAnswer,
  SurveyQuestion,
} from "../editors/operations/lib/types.js";

/** Rows a table question offers; the ones left empty aren't kept. */
export const GRID_ROWS = 15;
const LONGEST_TEXT = 10_000;
/** The most steps a rating has after its first one. */
export const MOST_STEPS = 10;

/** The numbers a rating question offers. */
export function ratingSteps(question: Pick<SurveyQuestion, "ratingScale">) {
  const { min, max } = question.ratingScale ?? { min: 1, max: 5 };
  const steps = Math.min(Math.max(max - min, 0), MOST_STEPS);
  return Array.from({ length: steps + 1 }, (_, i) => min + i);
}

export const fieldName = (questionId: string) => `q:${questionId}`;
export const cellName = (questionId: string, row: number, columnId: string) =>
  `q:${questionId}:${row}:${columnId}`;

function answerOf(
  question: SurveyQuestion,
  form: URLSearchParams,
): SurveyAnswer | null {
  const answer: SurveyAnswer = {
    questionId: question.id,
    text: null,
    optionIds: [],
    rating: null,
    rows: [],
  };
  const name = fieldName(question.id);
  const text = (field: string) =>
    (form.get(field) ?? "").trim().slice(0, LONGEST_TEXT) || null;
  const known = (options: { id: string }[], id: string | null) =>
    options.some((option) => option.id === id) ? id : null;

  switch (question.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT":
      answer.text = text(name);
      return answer.text ? answer : null;
    case "SINGLE_SELECT":
    case "MULTI_SELECT": {
      const chosen = new Set(form.getAll(name));
      const ids = question.options
        .map((option) => option.id)
        .filter((id) => chosen.has(id));
      answer.optionIds =
        question.type === "SINGLE_SELECT" ? ids.slice(0, 1) : ids;
      return ids.length > 0 ? answer : null;
    }
    case "RATING": {
      const rating = Number(form.get(name) || NaN);
      if (!ratingSteps(question).includes(rating)) return null;
      answer.rating = rating;
      return answer;
    }
    case "GRID":
      answer.rows = Array.from({ length: GRID_ROWS }, (_, row) => ({
        cells: question.columns.map((column) => {
          const field = cellName(question.id, row, column.id);
          return {
            columnId: column.id,
            text: column.type === "TEXT" ? text(field) : null,
            optionId:
              column.type === "SELECT"
                ? known(column.options, form.get(field))
                : null,
          };
        }),
      })).filter(({ cells }) =>
        cells.some((cell) => cell.text ?? cell.optionId),
      );
      return answer.rows.length > 0 ? answer : null;
  }
}

/**
 * The answers in a sent form. Only what the survey asks for is taken, so a
 * made-up form can't put anything else into the document.
 */
export function readAnswers(
  questions: readonly SurveyQuestion[],
  form: URLSearchParams,
): { answers: SurveyAnswer[]; missing: Set<string> } {
  const answers: SurveyAnswer[] = [];
  const missing = new Set<string>();
  for (const question of questions) {
    const answer = answerOf(question, form);
    if (answer) answers.push(answer);
    else if (question.required) missing.add(question.id);
  }
  return { answers, missing };
}
