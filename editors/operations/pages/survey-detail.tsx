import { useState } from "react";
import { SurveyAnalytics } from "../components/surveys/survey-analytics.js";
import { SurveyBuilder } from "../components/surveys/survey-builder.js";
import { SurveyResponses } from "../components/surveys/survey-responses.js";
import { SurveyShare } from "../components/surveys/survey-share.js";
import { SurveyStatusChip } from "../components/surveys/survey-status.js";
import { EmptyState, InlineText, Tabs } from "../components/ui.js";
import { surveyApi } from "../lib/api.js";
import { useSurveys } from "../lib/hooks.js";
import { Link, useParams } from "../nav.js";

export default function SurveyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: surveys } = useSurveys();
  const [tab, setTab] = useState("build");
  const survey = surveys.find((s) => s.id === id);

  if (!survey)
    return (
      <EmptyState>
        <p>This survey isn't in the space any more.</p>
        <Link href="/surveys" className="ops-link">
          All surveys
        </Link>
      </EmptyState>
    );

  return (
    <>
      <Link href="/surveys" className="ops-link text-xs">
        All surveys
      </Link>
      <div className="mt-1 mb-4 flex items-center gap-3">
        <h1 className="min-w-0 flex-1">
          <InlineText
            label="Survey title"
            value={survey.title}
            placeholder="Untitled survey"
            className="-ml-2 text-xl font-extrabold md:text-2xl!"
            onSave={(title) => surveyApi.setTitle(survey.id, title)}
          />
        </h1>
        {survey.kind === "SURVEY" && (
          <SurveyStatusChip status={survey.status} />
        )}
      </div>
      {survey.kind === "SURVEY" && (
        <Tabs
          label="Part of the survey"
          value={tab}
          onPick={setTab}
          tabs={[
            { key: "build", label: "Questions" },
            { key: "share", label: "Share" },
            {
              key: "responses",
              label: `Responses (${survey.responses.length})`,
            },
            { key: "analytics", label: "Results" },
          ]}
        />
      )}
      {(survey.kind === "TEMPLATE" || tab === "build") && (
        <SurveyBuilder survey={survey} />
      )}
      {survey.kind === "SURVEY" && tab === "share" && (
        <SurveyShare survey={survey} />
      )}
      {survey.kind === "SURVEY" && tab === "responses" && (
        <SurveyResponses survey={survey} />
      )}
      {survey.kind === "SURVEY" && tab === "analytics" && (
        <SurveyAnalytics survey={survey} />
      )}
    </>
  );
}
