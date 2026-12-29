import type { GridRow, SurveyQuestion } from "../../lib/types.js";

/** The rows people filled in for a table question. */
export function AnswerTable({
  question,
  rows,
}: {
  question: SurveyQuestion;
  rows: GridRow[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-80 border-collapse text-sm">
        <thead>
          <tr>
            {question.columns.map((column) => (
              <th
                key={column.id}
                className="border-b border-ops-ink-600 px-2 py-1 text-left text-xs font-medium text-ops-mist-300"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {question.columns.map((column) => {
                const cell = row.cells.find((c) => c.columnId === column.id);
                return (
                  <td
                    key={column.id}
                    className="border-b border-ops-ink-600 px-2 py-1 text-ops-mist-200"
                  >
                    {(column.type === "SELECT"
                      ? column.options.find((o) => o.id === cell?.optionId)
                          ?.label
                      : cell?.text) || "–"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
