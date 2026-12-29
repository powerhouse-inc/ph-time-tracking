import { useState } from "react";
import { SurveyStatusChip } from "../components/surveys/survey-status.js";
import { EmptyState, PageHeader, Tabs } from "../components/ui.js";
import { createSurvey, createSurveyFromTemplate } from "../lib/api.js";
import { plural } from "../lib/format.js";
import { useSurveys } from "../lib/hooks.js";
import type { SurveyDoc, SurveyKind } from "../lib/types.js";
import { Link, useRouter } from "../nav.js";

export default function SurveysPage() {
  const { data: surveys } = useSurveys();
  const router = useRouter();
  const [kind, setKind] = useState<SurveyKind>("SURVEY");
  const [busy, setBusy] = useState(false);

  const templates = surveys.filter((survey) => survey.kind === "TEMPLATE");
  const shown = surveys.filter((survey) => survey.kind === kind);

  const open = async (creating: Promise<string>) => {
    setBusy(true);
    try {
      router.push(`/surveys/${await creating}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Surveys"
        subtitle="Ask clients or the team, with a link that needs no account."
        action={
          <div className="flex flex-wrap gap-2">
            {kind === "SURVEY" && templates.length > 0 && (
              <select
                aria-label="New survey from a template"
                className="ops-input"
                disabled={busy}
                value=""
                onChange={(event) => {
                  const template = templates.find(
                    ({ id }) => id === event.target.value,
                  );
                  if (template)
                    void open(
                      createSurveyFromTemplate(template, {
                        title: template.title,
                        clientId: null,
                        clientName: null,
                      }),
                    );
                }}
              >
                <option value="" disabled>
                  From a template…
                </option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.title || "Untitled template"}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="ops-btn-primary"
              disabled={busy}
              onClick={() => void open(createSurvey("", kind))}
            >
              {kind === "SURVEY" ? "New survey" : "New template"}
            </button>
          </div>
        }
      />
      <Tabs
        label="Surveys or templates"
        value={kind}
        onPick={setKind}
        tabs={[
          { key: "SURVEY", label: "Surveys" },
          { key: "TEMPLATE", label: "Templates" },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState>
          {kind === "SURVEY"
            ? "No surveys yet. Make one to ask your first question."
            : "No templates yet. A template is a survey you start others from."}
        </EmptyState>
      ) : (
        <div className="ops-card divide-y divide-ops-ink-600 overflow-hidden">
          {shown.map((survey) => (
            <SurveyRow key={survey.id} survey={survey} />
          ))}
        </div>
      )}
    </>
  );
}

function SurveyRow({ survey }: { survey: SurveyDoc }) {
  const about = [
    survey.clientName,
    plural(survey.questions.length, "question"),
    survey.kind === "SURVEY" && plural(survey.responses.length, "response"),
  ];
  return (
    <Link
      href={`/surveys/${survey.id}`}
      className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-ops-ink-700!"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-ops-mist-100">
          {survey.title || "Untitled survey"}
        </span>
        <span className="block truncate text-xs text-ops-mist-300">
          {about.filter(Boolean).join(" · ")}
        </span>
      </span>
      {survey.kind === "SURVEY" && <SurveyStatusChip status={survey.status} />}
    </Link>
  );
}
