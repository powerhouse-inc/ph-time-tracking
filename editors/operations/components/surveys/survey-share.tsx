import { useState } from "react";
import { surveyApi, surveyShareLink } from "../../lib/api.js";
import { toast } from "../../lib/toast.js";
import type { SurveyDoc } from "../../lib/types.js";
import { Confirm } from "../modal.js";

const STATE = {
  DRAFT: "Not published yet. Nobody can answer.",
  OPEN: "Open. Anyone with the link can answer, without an account.",
  CLOSED: "Closed. The link doesn't take answers any more.",
};

export function SurveyShare({ survey }: { survey: SurveyDoc }) {
  const [replacing, setReplacing] = useState(false);
  const link = surveyShareLink(survey);
  const noQuestions = survey.questions.length === 0;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Link copied", "success");
    } catch {
      toast("Select the link and copy it yourself: the browser refused.");
    }
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div className="ops-card flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="min-w-0 flex-1 text-sm text-ops-mist-200">
          {noQuestions && survey.status === "DRAFT"
            ? "Add a question first, then publish."
            : STATE[survey.status]}
        </p>
        {survey.status === "DRAFT" && (
          <button
            type="button"
            className="ops-btn-primary"
            disabled={noQuestions}
            onClick={() => void surveyApi.publish(survey.id)}
          >
            Publish
          </button>
        )}
        {survey.status === "OPEN" && (
          <button
            type="button"
            className="ops-btn-ghost"
            onClick={() => void surveyApi.close(survey.id)}
          >
            Close survey
          </button>
        )}
        {survey.status === "CLOSED" && (
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => void surveyApi.reopen(survey.id)}
          >
            Open again
          </button>
        )}
      </div>

      {link && (
        <div className="ops-card flex flex-col gap-3 p-5">
          <label className="flex flex-col gap-1.5">
            <span className="ops-label">Link to send</span>
            <input
              readOnly
              className="ops-input w-full font-mono text-xs"
              value={link}
              onFocus={(event) => event.target.select()}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="ops-btn-primary"
              onClick={() => void copy(link)}
            >
              Copy link
            </button>
            <a
              className="ops-btn-ghost"
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              Open page
            </a>
            <button
              type="button"
              className="ops-btn-quiet"
              onClick={() => setReplacing(true)}
            >
              Replace link
            </button>
          </div>
        </div>
      )}
      {survey.status !== "DRAFT" && !link && (
        <p className="text-sm text-ops-mist-300">
          This drive is only on this device, so the survey has no link. Create
          it in a drive on a server to send it.
        </p>
      )}
      {replacing && (
        <Confirm
          title="Replace the link?"
          action="Replace link"
          onConfirm={() => void surveyApi.regenerateToken(survey.id)}
          onClose={() => setReplacing(false)}
        >
          The link you sent stops working at once. Answers you have stay.
        </Confirm>
      )}
    </div>
  );
}
