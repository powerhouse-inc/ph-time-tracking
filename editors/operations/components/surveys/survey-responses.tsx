import { ChevronDown, Trash2 } from "lucide-react";
import { useState } from "react";
import { surveyApi } from "../../lib/api.js";
import { fmtDate, plural } from "../../lib/format.js";
import type {
  SurveyAnswer,
  SurveyDoc,
  SurveyQuestion,
} from "../../lib/types.js";
import { Confirm } from "../modal.js";
import { EmptyState } from "../ui.js";
import { AnswerTable } from "./answer-table.js";

export function SurveyResponses({ survey }: { survey: SurveyDoc }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  if (survey.responses.length === 0)
    return (
      <EmptyState>
        No responses yet. Send the link from the Share tab.
      </EmptyState>
    );

  const newestFirst = survey.responses
    .map((response, index) => ({ response, number: index + 1 }))
    .reverse();

  return (
    <div className="ops-card divide-y divide-ops-ink-600">
      {newestFirst.map(({ response, number }) => {
        const open = openId === response.id;
        return (
          <div key={response.id}>
            <div className="flex items-center gap-2 pr-3">
              <button
                type="button"
                aria-expanded={open}
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left"
                onClick={() => setOpenId(open ? null : response.id)}
              >
                <ChevronDown
                  size={16}
                  className={`flex-none text-ops-mist-400 ${open ? "" : "-rotate-90"}`}
                />
                <span className="font-medium text-ops-mist-100">
                  Response {number}
                </span>
                <span className="text-xs text-ops-mist-300">
                  {fmtDate(response.submittedAt)} ·{" "}
                  {plural(response.answers.length, "answer")}
                </span>
              </button>
              <button
                type="button"
                className="ops-icon-btn"
                aria-label={`Delete response ${number}`}
                onClick={() => setDeleting(response.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
            {open && (
              <dl className="flex flex-col gap-3 px-11 pb-4">
                {survey.questions.map((question) => (
                  <div key={question.id}>
                    <dt className="text-xs text-ops-mist-300">
                      {question.title || "Untitled question"}
                    </dt>
                    <dd className="text-sm whitespace-pre-wrap text-ops-mist-100">
                      <AnswerValue
                        question={question}
                        answer={response.answers.find(
                          (answer) => answer.questionId === question.id,
                        )}
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      })}
      {deleting && (
        <Confirm
          title="Delete this response?"
          action="Delete response"
          onConfirm={() => void surveyApi.deleteResponse(survey.id, deleting)}
          onClose={() => setDeleting(null)}
        >
          Its answers are removed from the analytics too.
        </Confirm>
      )}
    </div>
  );
}

function AnswerValue({
  question,
  answer,
}: {
  question: SurveyQuestion;
  answer: SurveyAnswer | undefined;
}) {
  if (answer && answer.rows.length > 0)
    return <AnswerTable question={question} rows={answer.rows} />;
  const chosen = question.options
    .filter((option) => answer?.optionIds.includes(option.id))
    .map((option) => option.label)
    .join(", ");
  return answer?.text || chosen || answer?.rating || "–";
}
