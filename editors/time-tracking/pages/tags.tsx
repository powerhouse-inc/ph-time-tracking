import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Confirm } from "../components/modal.js";
import {
  EmptyState,
  hasWords,
  InlineText,
  PageHeader,
  SearchField,
} from "../components/ui.js";
import { sumOf, type Row } from "../lib/report.js";
import { useLogOf, useMayChangeAll, useRights, useRows } from "../lib/space.js";
import { formatDuration } from "../lib/time.js";

export default function TagsPage() {
  const rows = useRows();
  const logOf = useLogOf();
  const { manages } = useRights();
  const editable = useMayChangeAll();
  const [words, setWords] = useState("");
  const [removing, setRemoving] = useState<string>();
  const tags = useMemo(() => {
    const pairs = rows.flatMap((row) => row.tags.map((tag) => ({ tag, row })));
    return [...Map.groupBy(pairs, ({ tag }) => tag)]
      .map(([name, own]) => ({ name, rows: own.map(({ row }) => row) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const retag = async (own: readonly Row[], from: string, to?: string) => {
    const sheets = new Map(own.map((row) => [row.sheetId, row]));
    for (const { sheetId, owner, person } of sheets.values())
      await logOf({ address: owner, name: person }, sheetId)?.retag(from, to);
  };
  const doomed = tags.find((tag) => tag.name === removing);

  return (
    <>
      <PageHeader title="Tags">
        {tags.length > 5 && (
          <SearchField label="Find a tag" value={words} onType={setWords} />
        )}
      </PageHeader>
      {tags.length === 0 ? (
        <EmptyState title="No tags yet">
          <p>
            Give an entry a tag to find it again, such as “meeting” or
            “support”. Reports can be filtered by them.
          </p>
        </EmptyState>
      ) : (
        <div className="tt-card max-w-3xl overflow-x-auto">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Tag</th>
                <th data-number className="tt-wide">
                  Entries
                </th>
                <th data-number>{manages ? "Time" : "Your time"}</th>
                {editable && <th className="w-12" />}
              </tr>
            </thead>
            <tbody>
              {tags
                .filter(({ name }) => hasWords(words, name))
                .map(({ name, rows: own }) => (
                  <tr key={name}>
                    <td className={editable ? "px-2! py-1!" : ""}>
                      {editable ? (
                        <InlineText
                          className="font-medium"
                          label={`Name of ${name}`}
                          value={name}
                          required
                          onSave={(to) => retag(own, name, to)}
                        />
                      ) : (
                        name
                      )}
                    </td>
                    <td data-number className="tt-wide text-tt-muted">
                      {own.length}
                    </td>
                    <td data-number>{formatDuration(sumOf(own).seconds)}</td>
                    {editable && (
                      <td className="py-1!">
                        <button
                          type="button"
                          className="tt-icon-btn"
                          aria-label={`Delete ${name}`}
                          title={`Delete ${name}`}
                          onClick={() => setRemoving(name)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      {doomed && (
        <Confirm
          title={`Delete the tag “${doomed.name}”?`}
          action="Delete"
          onConfirm={() => void retag(doomed.rows, doomed.name)}
          onClose={() => setRemoving(undefined)}
        >
          It is taken off{" "}
          {doomed.rows.length === 1
            ? "the one entry that has it"
            : `the ${doomed.rows.length} entries that have it`}
          . Their time stays.
        </Confirm>
      )}
    </>
  );
}
