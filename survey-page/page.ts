import type {
  QuestionOption,
  SurveyDoc,
  SurveyQuestion,
} from "../editors/operations/lib/types.js";
import { cellName, fieldName, GRID_ROWS, ratingSteps } from "./answers.js";

export type SurveyDefinition = Pick<
  SurveyDoc,
  "title" | "description" | "sections" | "questions"
>;

/** Rows of a table that are in sight; the rest unfold. */
const ROWS_IN_SIGHT = 4;

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const esc = (text: string) => text.replace(/[&<>"']/g, (c) => ENTITIES[c]);

const STYLE = `
:root{color-scheme:light dark;--bg:#f1f2f5;--card:#fff;--line:#b9bec8;--soft:#dcdfe5;--text:#17191d;--dim:#4b515c;--accent:#a5259a;--on:#fff;--bad:#c02626}
@media(prefers-color-scheme:dark){:root{--bg:#111216;--card:#1e2026;--line:#525865;--soft:#363a44;--text:#f3f4f6;--dim:#bcc2cc;--accent:#ec8ce0;--on:#1a0a18;--bad:#f58080}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:42rem;margin:0 auto;padding:2.5rem 1rem 4rem;display:flex;flex-direction:column;gap:1.25rem}
h1{font-size:1.6rem;line-height:1.25;margin:0}h2{font-size:1.1rem;margin:0}
p{margin:0;white-space:pre-wrap}.dim{color:var(--dim);font-size:.9rem}
form{display:contents}
section,.note{background:var(--card);border:1px solid var(--soft);border-radius:.75rem;padding:1.25rem;display:flex;flex-direction:column;gap:1.5rem}
.note{text-align:center;padding:3rem 1.5rem;gap:.5rem}
fieldset{border:0;margin:0;padding:0;min-width:0;display:flex;flex-direction:column;gap:.5rem}
legend{padding:0;font-weight:600;margin-bottom:.5rem}
legend .dim{display:block;font-weight:400}
.star{color:var(--bad)}.bad{color:var(--bad);font-size:.9rem;font-weight:600}
input[type=text],textarea,select{width:100%;font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:.5rem;padding:.55rem .75rem;min-height:2.75rem}
textarea{min-height:7rem;resize:vertical}
input[type=radio],input[type=checkbox]{width:1.15rem;height:1.15rem;margin:0;flex:none;accent-color:var(--accent)}
.pick{display:flex;gap:.65rem;align-items:center;min-height:2.5rem;cursor:pointer}
.scale{display:flex;flex-wrap:wrap;gap:.4rem}
.scale label{position:relative;cursor:pointer}
.scale input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.scale span{display:grid;place-items:center;min-width:2.75rem;height:2.75rem;padding:0 .5rem;border:1px solid var(--line);border-radius:.5rem;font-weight:600}
.scale input:checked+span{background:var(--accent);border-color:var(--accent);color:var(--on)}
.ends{display:flex;justify-content:space-between;gap:1rem}
.wide{overflow-x:auto}table{border-collapse:collapse;width:100%}th{text-align:left;font-size:.85rem;color:var(--dim);padding:0 .25rem .35rem}
td{padding:.2rem .25rem;min-width:8.5rem}summary{cursor:pointer;color:var(--accent);font-weight:600;min-height:2.5rem;padding:.5rem 0}
button{font:inherit;font-weight:700;border:0;border-radius:.6rem;background:var(--accent);color:var(--on);padding:.75rem 1.5rem;min-height:2.9rem;align-self:flex-start;cursor:pointer}
:focus-visible,.scale input:focus-visible+span{outline:3px solid var(--accent);outline-offset:2px}
`;

/** The response's Content-Security-Policy: this page runs no scripts and is shown in no other site. */
export const SURVEY_PAGE_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

const page = (title: string, body: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;

/** A page that only says something, such as "Thank you". */
export const messagePage = (title: string, text: string) =>
  page(
    title,
    `<div class="note"><h1>${esc(title)}</h1><p class="dim">${esc(text)}</p></div>`,
  );

function choice(
  type: "radio" | "checkbox",
  name: string,
  value: string,
  label: string,
  form: URLSearchParams,
  required = false,
) {
  const checked = form.getAll(name).includes(value) ? " checked" : "";
  return `<input type="${type}" name="${esc(name)}" value="${esc(value)}"${checked}${required ? " required" : ""}><span>${esc(label)}</span>`;
}

function select(
  name: string,
  label: string,
  options: QuestionOption[],
  form: URLSearchParams,
) {
  const items = options.map(
    (option) =>
      `<option value="${esc(option.id)}"${form.get(name) === option.id ? " selected" : ""}>${esc(option.label)}</option>`,
  );
  return `<select name="${esc(name)}" aria-label="${esc(label)}"><option value="">–</option>${items.join("")}</select>`;
}

function grid(question: SurveyQuestion, form: URLSearchParams) {
  const rows = Array.from({ length: GRID_ROWS }, (_, row) => {
    const cells = question.columns.map((column) => {
      const name = cellName(question.id, row, column.id);
      const label = `${column.label}, row ${row + 1}`;
      return `<td>${
        column.type === "SELECT"
          ? select(name, label, column.options, form)
          : `<input type="text" name="${esc(name)}" aria-label="${esc(label)}" value="${esc(form.get(name) ?? "")}">`
      }</td>`;
    });
    return `<tr>${cells.join("")}</tr>`;
  });
  const head = `<thead><tr>${question.columns.map((column) => `<th>${esc(column.label)}</th>`).join("")}</tr></thead>`;
  const table = (some: string[]) =>
    `<div class="wide"><table>${head}<tbody>${some.join("")}</tbody></table></div>`;
  return `${table(rows.slice(0, ROWS_IN_SIGHT))}<details><summary>More rows</summary>${table(rows.slice(ROWS_IN_SIGHT))}</details>`;
}

function field(question: SurveyQuestion, form: URLSearchParams): string {
  const name = fieldName(question.id);
  const required = question.required ? " required" : "";
  const label = esc(question.title || "Untitled question");
  switch (question.type) {
    case "SHORT_TEXT":
      return `<input type="text" name="${esc(name)}" aria-label="${label}" value="${esc(form.get(name) ?? "")}"${required}>`;
    case "LONG_TEXT":
      return `<textarea name="${esc(name)}" aria-label="${label}"${required}>${esc(form.get(name) ?? "")}</textarea>`;
    case "SINGLE_SELECT":
    case "MULTI_SELECT": {
      const one = question.type === "SINGLE_SELECT";
      return question.options
        .map(
          (option) =>
            `<label class="pick">${choice(one ? "radio" : "checkbox", name, option.id, option.label, form, one && question.required)}</label>`,
        )
        .join("");
    }
    case "RATING": {
      const { minLabel, maxLabel } = question.ratingScale ?? {};
      const steps = ratingSteps(question).map(
        (step) =>
          `<label>${choice("radio", name, `${step}`, `${step}`, form, question.required)}</label>`,
      );
      const ends =
        minLabel || maxLabel
          ? `<div class="ends dim"><span>${esc(minLabel ?? "")}</span><span>${esc(maxLabel ?? "")}</span></div>`
          : "";
      return `<div class="scale">${steps.join("")}</div>${ends}`;
    }
    case "GRID":
      return grid(question, form);
  }
}

/**
 * The survey as a page of its own, without scripts: the same page serves the
 * people who answer and the preview beside the builder. `sent` holds what a
 * person already filled in when something was missing.
 */
export function surveyPage(
  survey: SurveyDefinition,
  {
    responseId,
    sent = new URLSearchParams(),
    missing = new Set<string>(),
  }: {
    /** Names this visit's response, so a form sent twice counts once. */
    responseId?: string;
    sent?: URLSearchParams;
    missing?: ReadonlySet<string>;
  } = {},
): string {
  const title = survey.title || "Untitled survey";
  const sections = survey.sections.map((section) => {
    const questions = survey.questions
      .filter((question) => question.sectionId === section.id)
      .map(
        (question) =>
          `<fieldset><legend>${esc(question.title || "Untitled question")}${question.required ? ' <span class="star" title="Required">*</span>' : ""}${question.helpText ? `<span class="dim">${esc(question.helpText)}</span>` : ""}</legend>${field(question, sent)}${missing.has(question.id) ? '<p class="bad">Please answer this question.</p>' : ""}</fieldset>`,
      );
    if (questions.length === 0) return "";
    const heading = section.title
      ? `<div><h2>${esc(section.title)}</h2>${section.description ? `<p class="dim">${esc(section.description)}</p>` : ""}</div>`
      : "";
    return `<section>${heading}${questions.join("")}</section>`;
  });
  const intro = `<header><h1>${esc(title)}</h1>${survey.description ? `<p class="dim">${esc(survey.description)}</p>` : ""}</header>`;
  if (survey.questions.length === 0)
    return page(title, `${intro}<p class="dim">No questions yet.</p>`);
  const warning =
    missing.size > 0
      ? `<p class="bad" role="alert">${missing.size === 1 ? "One question needs" : `${missing.size} questions need`} an answer before you can send this.</p>`
      : "";
  return page(
    title,
    `${intro}${warning}<form method="post"><input type="hidden" name="response" value="${esc(responseId ?? "")}">${sections.join("")}<button>Send answers</button></form>`,
  );
}
