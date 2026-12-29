import type { ReactNode } from "react";
import { fmtDate, plural } from "../../lib/format.js";
import {
  answersFor,
  completionRate,
  groupBySection,
  optionTallies,
  ratingStats,
  textAnswers,
} from "../../lib/survey-helpers.js";
import type { SurveyDoc, SurveyQuestion } from "../../lib/types.js";
import { EmptyState, Stat } from "../ui.js";
import { AnswerTable } from "./answer-table.js";

export function SurveyAnalytics({ survey }: { survey: SurveyDoc }) {
  if (survey.responses.length === 0)
    return <EmptyState>Results show here after the first response.</EmptyState>;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3!">
        <Stat label="Responses" value={`${survey.responses.length}`} />
        <Stat
          label="All required answered"
          value={`${Math.round(completionRate(survey) * 100)}%`}
        />
        <Stat label="Published" value={fmtDate(survey.publishedAt)} />
      </div>
      {groupBySection(survey).map(
        ({ section, questions }) =>
          questions.length > 0 && (
            <section key={section.id} className="flex flex-col gap-3">
              <h2 className="text-sm font-bold text-ops-mist-200">
                {section.title}
              </h2>
              {questions.map((question) => (
                <div
                  key={question.id}
                  className="ops-card flex flex-col gap-3 p-4"
                >
                  <h3 className="text-sm font-medium text-ops-mist-100">
                    {question.title || "Untitled question"}
                  </h3>
                  <QuestionResults survey={survey} question={question} />
                </div>
              ))}
            </section>
          ),
      )}
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-xs text-ops-mist-300">{children}</p>
);

function QuestionResults({
  survey,
  question,
}: {
  survey: SurveyDoc;
  question: SurveyQuestion;
}) {
  const answered = answersFor(survey, question.id).length;
  if (answered === 0) return <Note>Nobody answered this one.</Note>;

  if (question.type === "SINGLE_SELECT" || question.type === "MULTI_SELECT")
    return (
      <Bars
        of={answered}
        bars={optionTallies(survey, question).map(({ id, label, count }) => ({
          key: id,
          label,
          count,
        }))}
      />
    );

  if (question.type === "RATING") {
    const { average, count, distribution } = ratingStats(survey, question);
    return (
      <>
        <Note>
          <strong className="text-lg text-ops-mist-100">
            {average?.toFixed(1)}
          </strong>{" "}
          on average, from {plural(count, "answer")}
        </Note>
        <Bars
          of={count}
          bars={distribution.map(({ value, count: given }) => ({
            key: `${value}`,
            label: `${value}`,
            count: given,
          }))}
        />
      </>
    );
  }

  if (question.type === "GRID")
    return (
      <AnswerTable
        question={question}
        rows={answersFor(survey, question.id).flatMap(({ rows }) => rows)}
      />
    );

  return (
    <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
      {textAnswers(survey, question.id).map((text, index) => (
        <li
          key={index}
          className="rounded-lg bg-ops-ink-700 px-3 py-2 text-sm whitespace-pre-wrap text-ops-mist-200"
        >
          {text}
        </li>
      ))}
    </ul>
  );
}

/** How many of those who answered chose each one. */
function Bars({
  bars,
  of,
}: {
  bars: { key: string; label: string; count: number }[];
  of: number;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {bars.map(({ key, label, count }) => {
        const share = Math.round((count / of) * 100);
        return (
          <li key={key} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
            <span className="min-w-0 text-xs break-words text-ops-mist-200">
              {label}
            </span>
            <span className="text-xs text-ops-mist-300 tabular-nums">
              {count} · {share}%
            </span>
            <span className="col-span-2 h-2 overflow-hidden rounded-full bg-ops-ink-700">
              <span
                className="block h-full rounded-full bg-ops-magenta"
                style={{ width: `${share}%` }}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
