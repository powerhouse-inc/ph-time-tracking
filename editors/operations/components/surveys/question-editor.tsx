import { Plus, X } from "lucide-react";
import { useState } from "react";
import { MOST_STEPS } from "../../../../survey-page/answers.js";
import { surveyApi } from "../../lib/api.js";
import {
  QUESTION_TYPES,
  blankQuestion,
  uid,
} from "../../lib/survey-helpers.js";
import type {
  GridColumn,
  QuestionOption,
  QuestionType,
  RatingScale,
  SurveyQuestion,
} from "../../lib/types.js";
import { Field, SavedField } from "../fields.js";

type Draft = Omit<SurveyQuestion, "id" | "sectionId">;

function draftOf({ id: _, sectionId: __, ...draft }: SurveyQuestion): Draft {
  return draft;
}

/** `list` with the item that has `id` changed. */
const changed = <T extends { id: string }>(
  list: T[],
  id: string,
  change: Partial<T>,
) => list.map((item) => (item.id === id ? { ...item, ...change } : item));
const without = <T extends { id: string }>(list: T[], id: string) =>
  list.filter((item) => item.id !== id);

/**
 * One question's settings. A question is saved as a whole, so the open editor
 * holds it: two changes right after each other then don't undo one another.
 */
export function QuestionEditor({
  surveyId,
  question,
}: {
  surveyId: string;
  question: SurveyQuestion;
}) {
  const [draft, setDraft] = useState(() => draftOf(question));
  const save = (change: Partial<Draft>) => {
    const next = { ...draft, ...change };
    setDraft(next);
    void surveyApi.updateQuestion(surveyId, question.id, next);
  };

  const changeType = (type: QuestionType) => {
    const { options, ratingScale, columns } = blankQuestion(
      question.sectionId,
      type,
    );
    save({
      type,
      options:
        options.length > 0 && draft.options.length > 0
          ? draft.options
          : options,
      ratingScale,
      columns,
    });
  };

  return (
    <div className="flex flex-col gap-3 border-t border-ops-ink-600 p-3">
      <SavedField
        label="Question"
        value={draft.title}
        placeholder="What do you want to know?"
        onSave={(title) => save({ title })}
      />
      <SavedField
        label="Help under the question"
        value={draft.helpText ?? ""}
        onSave={(helpText) => save({ helpText: helpText || null })}
      />
      <Field label="Type">
        <select
          className="ops-input"
          value={draft.type}
          onChange={(event) => changeType(event.target.value as QuestionType)}
        >
          {QUESTION_TYPES.map(({ type, label }) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      {(draft.type === "SINGLE_SELECT" || draft.type === "MULTI_SELECT") && (
        <Options
          options={draft.options}
          onChange={(options) => save({ options })}
        />
      )}
      {draft.ratingScale && (
        <Rating
          scale={draft.ratingScale}
          onChange={(change) =>
            draft.ratingScale &&
            save({ ratingScale: { ...draft.ratingScale, ...change } })
          }
        />
      )}
      {draft.type === "GRID" && (
        <Columns
          columns={draft.columns}
          onChange={(columns) => save({ columns })}
        />
      )}

      <label className="flex min-h-9 items-center gap-2 text-sm text-ops-mist-200">
        <input
          type="checkbox"
          checked={draft.required}
          onChange={(event) => save({ required: event.target.checked })}
        />
        Has to be answered
      </label>
    </div>
  );
}

/** A name in a list; leaving it saves, and an emptied one goes back. */
function NameRow({
  label,
  value,
  onSave,
  onRemove,
}: {
  label: string;
  value: string;
  onSave: (value: string) => void;
  /** None for the last one: a list to choose from can't be empty. */
  onRemove: (() => void) | undefined;
}) {
  return (
    <>
      <input
        key={value}
        className="ops-input min-w-0 flex-1"
        aria-label={label}
        defaultValue={value}
        onBlur={(event) => {
          const next = event.target.value.trim();
          if (!next) event.target.value = value;
          else if (next !== value) onSave(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <button
        type="button"
        className="ops-icon-btn"
        aria-label={`Remove ${value}`}
        disabled={!onRemove}
        onClick={onRemove}
      >
        <X size={16} />
      </button>
    </>
  );
}

function Options({
  options,
  onChange,
}: {
  options: QuestionOption[];
  onChange: (options: QuestionOption[]) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="ops-label">Choices</span>
      {options.map((option, index) => (
        <div key={option.id} className="flex items-center gap-1">
          <NameRow
            label={`Choice ${index + 1}`}
            value={option.label}
            onSave={(label) => onChange(changed(options, option.id, { label }))}
            onRemove={
              options.length > 1
                ? () => onChange(without(options, option.id))
                : undefined
            }
          />
        </div>
      ))}
      <button
        type="button"
        className="ops-btn-quiet self-start"
        onClick={() =>
          onChange([
            ...options,
            { id: uid(), label: `Option ${options.length + 1}` },
          ])
        }
      >
        <Plus size={14} /> Add choice
      </button>
    </div>
  );
}

const numbers = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

function Rating({
  scale,
  onChange,
}: {
  scale: RatingScale;
  onChange: (change: Partial<RatingScale>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="From">
        <select
          className="ops-input"
          value={scale.min}
          onChange={(event) => onChange({ min: Number(event.target.value) })}
        >
          {numbers(0, 1).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </Field>
      <Field label="To">
        <select
          className="ops-input"
          value={scale.max}
          onChange={(event) => onChange({ max: Number(event.target.value) })}
        >
          {numbers(2, MOST_STEPS).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </Field>
      <SavedField
        label="Name of the lowest"
        value={scale.minLabel ?? ""}
        placeholder="Not at all"
        onSave={(minLabel) => onChange({ minLabel: minLabel || null })}
      />
      <SavedField
        label="Name of the highest"
        value={scale.maxLabel ?? ""}
        placeholder="Very much"
        onSave={(maxLabel) => onChange({ maxLabel: maxLabel || null })}
      />
    </div>
  );
}

function Columns({
  columns,
  onChange,
}: {
  columns: GridColumn[];
  onChange: (columns: GridColumn[]) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="ops-label">Columns</span>
      {columns.map((column, index) => (
        <div
          key={column.id}
          className="flex flex-col gap-2 rounded-lg border border-ops-ink-600 p-2"
        >
          <div className="flex items-center gap-1">
            <NameRow
              label={`Column ${index + 1}`}
              value={column.label}
              onSave={(label) =>
                onChange(changed(columns, column.id, { label }))
              }
              onRemove={
                columns.length > 1
                  ? () => onChange(without(columns, column.id))
                  : undefined
              }
            />
          </div>
          <select
            aria-label={`What ${column.label} takes`}
            className="ops-input self-start"
            value={column.type}
            onChange={(event) => {
              const type = event.target.value as GridColumn["type"];
              onChange(
                changed(columns, column.id, {
                  type,
                  options:
                    type === "SELECT" ? [{ id: uid(), label: "Option 1" }] : [],
                }),
              );
            }}
          >
            <option value="TEXT">Text</option>
            <option value="SELECT">A choice</option>
          </select>
          {column.type === "SELECT" && (
            <Options
              options={column.options}
              onChange={(options) =>
                onChange(changed(columns, column.id, { options }))
              }
            />
          )}
        </div>
      ))}
      <button
        type="button"
        className="ops-btn-quiet self-start"
        onClick={() =>
          onChange([
            ...columns,
            {
              id: uid(),
              label: `Column ${columns.length + 1}`,
              type: "TEXT",
              options: [],
            },
          ])
        }
      >
        <Plus size={14} /> Add column
      </button>
    </div>
  );
}
