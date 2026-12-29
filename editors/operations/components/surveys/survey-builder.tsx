import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { surveyPage } from "../../../../survey-page/page.js";
import { surveyApi } from "../../lib/api.js";
import { plural } from "../../lib/format.js";
import { useWorkspace } from "../../lib/hooks.js";
import {
  QUESTION_TYPES,
  blankQuestion,
  groupBySection,
  questionTypeLabel,
  uid,
} from "../../lib/survey-helpers.js";
import type {
  QuestionType,
  SurveyDoc,
  SurveyQuestion,
  SurveySection,
} from "../../lib/types.js";
import { Field, SavedField } from "../fields.js";
import { Confirm } from "../modal.js";
import { InlineText } from "../ui.js";
import { QuestionEditor } from "./question-editor.js";

type Direction = -1 | 1;

/** The ids with the two given ones in each other's place. */
function swapped(ids: string[], a: string, b: string): string[] {
  return ids.map((id) => (id === a ? b : id === b ? a : id));
}

export function SurveyBuilder({ survey }: { survey: SurveyDoc }) {
  const { data: workspace } = useWorkspace();
  const clients = (workspace?.clients ?? []).filter(
    (client) =>
      client.status === "ACTIVE" || client.localId === survey.clientId,
  );
  const groups = groupBySection(survey);
  const preview = useMemo(() => surveyPage(survey), [survey]);

  return (
    <div className="grid gap-6 lg:grid-cols-2!">
      <div className="flex min-w-0 flex-col gap-4">
        {survey.responses.length > 0 && (
          <p className="text-xs text-ops-mist-300">
            {plural(survey.responses.length, "response")} already came in.
            Changing a question changes what they seem to answer.
          </p>
        )}
        <div className="ops-card flex flex-col gap-3 p-4">
          <SavedField
            label="Introduction"
            value={survey.description ?? ""}
            multiline
            placeholder="What the survey is for"
            onSave={(text) => surveyApi.setDescription(survey.id, text || null)}
          />
          {survey.kind === "SURVEY" && clients.length > 0 && (
            <Field label="Client">
              <select
                className="ops-input w-full"
                value={survey.clientId ?? ""}
                onChange={(event) => {
                  const client = clients.find(
                    (c) => c.localId === event.target.value,
                  );
                  void surveyApi.setRecipient(
                    survey.id,
                    client?.localId ?? null,
                    client?.name ?? null,
                  );
                }}
              >
                <option value="">No client</option>
                {clients.map((client) => (
                  <option key={client.localId} value={client.localId}>
                    {client.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>

        {groups.map(({ section, questions }, index) => (
          <SectionCard
            key={section.id}
            survey={survey}
            section={section}
            questions={questions}
            before={groups[index - 1]?.section.id}
            after={groups[index + 1]?.section.id}
          />
        ))}

        <button
          type="button"
          className="ops-btn-ghost self-start"
          onClick={() =>
            void surveyApi.addSection(survey.id, {
              title: groups.length === 0 ? "Questions" : "New section",
              description: null,
            })
          }
        >
          <Plus size={16} /> Add section
        </button>
      </div>

      <div className="min-w-0 lg:sticky! lg:top-4! lg:self-start!">
        <div className="ops-label mb-2">What people see</div>
        <iframe
          title="Preview of the survey"
          sandbox=""
          srcDoc={preview}
          className="ops-card block h-[70dvh] w-full"
        />
      </div>
    </div>
  );
}

/** Up, down and delete, for a section or a question. */
function RowTools({
  name,
  onUp,
  onDown,
  onDelete,
}: {
  name: string;
  onUp: (() => void) | undefined;
  onDown: (() => void) | undefined;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-none">
      <button
        type="button"
        className="ops-icon-btn"
        aria-label={`Move ${name} up`}
        disabled={!onUp}
        onClick={onUp}
      >
        <ArrowUp size={16} />
      </button>
      <button
        type="button"
        className="ops-icon-btn"
        aria-label={`Move ${name} down`}
        disabled={!onDown}
        onClick={onDown}
      >
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className="ops-icon-btn"
        aria-label={`Delete ${name}`}
        onClick={onDelete}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

function SectionCard({
  survey,
  section,
  questions,
  before,
  after,
}: {
  survey: SurveyDoc;
  section: SurveySection;
  questions: SurveyQuestion[];
  /** The sections around this one. */
  before: string | undefined;
  after: string | undefined;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<SurveyQuestion | "section" | null>(
    null,
  );

  const swapSections = (other: string | undefined) =>
    other &&
    (() =>
      void surveyApi.reorderSections(
        survey.id,
        swapped(
          survey.sections.map((s) => s.id),
          section.id,
          other,
        ),
      ));
  const swapQuestions = (index: number, direction: Direction) => {
    const [question, other] = [questions[index], questions[index + direction]];
    if (!question || !other) return undefined;
    return () =>
      void surveyApi.reorderQuestions(
        survey.id,
        swapped(
          survey.questions.map((q) => q.id),
          question.id,
          other.id,
        ),
      );
  };
  const add = (type: QuestionType) => {
    const id = uid();
    setOpen(id);
    void surveyApi.addQuestion(survey.id, {
      ...blankQuestion(section.id, type),
      id,
    });
  };
  const remove = (what: SurveyQuestion | "section") =>
    void (what === "section"
      ? surveyApi.deleteSection(survey.id, section.id)
      : surveyApi.deleteQuestion(survey.id, what.id));
  /** Something empty goes at once; anything with content is asked about. */
  const askToDelete = (what: SurveyQuestion | "section") => {
    const empty =
      what === "section"
        ? questions.length === 0
        : !what.title && survey.responses.length === 0;
    if (empty) remove(what);
    else setDeleting(what);
  };

  return (
    <section className="ops-card flex flex-col gap-3 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <InlineText
            label="Section title"
            value={section.title}
            required
            className="text-base font-bold"
            onSave={(title) =>
              surveyApi.updateSection(survey.id, section.id, { title })
            }
          />
          <InlineText
            label="Section description"
            value={section.description ?? ""}
            placeholder="Add a description"
            className="text-xs"
            onSave={(description) =>
              surveyApi.updateSection(survey.id, section.id, {
                description: description || null,
              })
            }
          />
        </div>
        <RowTools
          name="section"
          onUp={swapSections(before) || undefined}
          onDown={swapSections(after) || undefined}
          onDelete={() => askToDelete("section")}
        />
      </div>

      {questions.map((question, index) => (
        <div key={question.id} className="rounded-lg border border-ops-ink-600">
          <div className="flex items-center">
            <button
              type="button"
              aria-expanded={open === question.id}
              className="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-3 py-1.5 text-left"
              onClick={() => setOpen(open === question.id ? null : question.id)}
            >
              <ChevronDown
                size={16}
                className={`flex-none text-ops-mist-400 ${open === question.id ? "" : "-rotate-90"}`}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm text-ops-mist-100">
                  {question.title || "Untitled question"}
                </span>
                <span className="block text-xs text-ops-mist-300">
                  {questionTypeLabel(question.type)}
                  {question.required && ", required"}
                </span>
              </span>
            </button>
            <RowTools
              name="question"
              onUp={swapQuestions(index, -1)}
              onDown={swapQuestions(index, 1)}
              onDelete={() => askToDelete(question)}
            />
          </div>
          {open === question.id && (
            <QuestionEditor surveyId={survey.id} question={question} />
          )}
        </div>
      ))}

      <select
        aria-label="Add a question"
        className="ops-input self-start"
        value=""
        onChange={(event) => add(event.target.value as QuestionType)}
      >
        <option value="" disabled>
          Add a question…
        </option>
        {QUESTION_TYPES.map(({ type, label, hint }) => (
          <option key={type} value={type}>
            {label}: {hint.toLowerCase()}
          </option>
        ))}
      </select>

      {deleting && (
        <Confirm
          title={
            deleting === "section"
              ? `Delete "${section.title}"?`
              : `Delete "${deleting.title || "Untitled question"}"?`
          }
          action={deleting === "section" ? "Delete section" : "Delete question"}
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        >
          {deleting === "section"
            ? `Its ${plural(questions.length, "question")} go too.`
            : "The answers it got are no longer shown."}
        </Confirm>
      )}
    </section>
  );
}
