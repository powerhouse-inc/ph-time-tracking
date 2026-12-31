import { useEditorFileDrop } from "@powerhousedao/reactor-browser";
import { Upload } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { PageHeader, Stepper } from "../components/ui.js";
import { reasonOf } from "../data/access.js";
import { useDriveWritable } from "../data/drive-data.js";
import { importTime, undoImport, type ImportResult } from "../lib/api.js";
import {
  matchPeople,
  planImport,
  teamOf,
  type ImportPlan,
} from "../lib/import.js";
import { useMe, useSheets, useWorkspace } from "../lib/space.js";
import { formatDuration, totalSeconds } from "../lib/time.js";
import { toast } from "../lib/toast.js";
import { readToggl, type DateOrder, type TogglFile } from "../lib/toggl.js";
import { Link } from "../nav.js";

const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
const zones = [
  ...new Set([here, "UTC", ...Intl.supportedValuesOf("timeZone")]),
];
const number = (count: number) => count.toLocaleString("en-US");
const some = (count: number, one: string, many = one + "s") =>
  `${number(count)} ${count === 1 ? one : many}`;
const countOf = (count: number) => some(count, "entry", "entries");

interface Selection {
  id: string;
  files: TogglFile[];
}

type Stage =
  | { selection: Selection }
  | { status: string }
  | { plan: ImportPlan; result: ImportResult; undoError?: string };

export default function ImportPage() {
  const [stage, setStage] = useState<Stage>();
  const writable = useDriveWritable();
  const reset = () => setStage(undefined);
  async function start(plan: ImportPlan, previous?: ImportResult) {
    setStage({ status: "Importing…" });
    const result = await importTime(
      plan,
      ({ entries, clients, projects }) => {
        setStage({
          status: entries
            ? `Imported ${number(entries)} of ${countOf(plan.entries.length)}`
            : `Added ${some(clients, "client")} and ${some(projects, "project")}`,
        });
      },
      previous,
    );
    setStage({ plan, result });
  }
  async function undo(plan: ImportPlan, result: ImportResult) {
    setStage({ status: "Removing entries…" });
    try {
      await undoImport(result, (removed) =>
        setStage({
          status: `Removed ${number(removed)} of ${countOf(result.entries + (result.unsure?.ids.length ?? 0))}`,
        }),
      );
      reset();
      toast(
        result.unsure
          ? "Took back all entries of this import"
          : `Took back ${countOf(result.entries)}`,
      );
    } catch (error) {
      setStage({
        plan,
        result,
        undoError: reasonOf(error, "remove all of the entries"),
      });
    }
  }
  let content: ReactNode;
  if (!stage)
    content = <Choose onChoose={(selection) => setStage({ selection })} />;
  else if ("selection" in stage)
    content = (
      <Check
        selection={stage.selection}
        writable={writable}
        onBack={reset}
        onImport={(next) => void start(next)}
      />
    );
  else if ("status" in stage)
    content = (
      <p role="status" className="tt-card p-5">
        {stage.status}
      </p>
    );
  else {
    const { plan, result, undoError } = stage;
    const canUndo = result.entries > 0 || !!result.unsure;
    content = (
      <div className="tt-card flex flex-col gap-3 p-5">
        {result.error ? (
          <>
            <h2 className="font-semibold">Import stopped</h2>
            <p role="alert">{result.error}</p>
            <p>
              Added {countOf(result.entries)}, {some(result.clients, "client")}{" "}
              and {some(result.projects, "project")}.
              {result.unsure &&
                ` No answer came for the next ${countOf(result.unsure.ids.length)}: they may be here, too.`}
            </p>
          </>
        ) : (
          <>
            <h2 className="font-semibold">Done</h2>
            <p>
              Imported {countOf(result.entries)} for {peopleCount(result)}.
            </p>
            <Link className="tt-link self-start" href="/reports">
              See Reports
            </Link>
          </>
        )}
        {undoError && <p role="alert">Undo stopped. {undoError}</p>}
        <div className="flex flex-wrap gap-2">
          {result.error && !undoError && (
            <button
              type="button"
              className="tt-btn-primary"
              disabled={!writable}
              onClick={() => void start(plan, result)}
            >
              Try again
            </button>
          )}
          {canUndo && (
            <button
              type="button"
              className="tt-btn-ghost"
              disabled={!writable}
              onClick={() => void undo(plan, result)}
            >
              Undo
            </button>
          )}
          <button type="button" className="tt-btn-ghost" onClick={reset}>
            Import more
          </button>
        </div>
        {canUndo && (
          <p className="text-xs text-tt-muted">
            Undo removes these entries only. Clients and projects stay.
          </p>
        )}
      </div>
    );
  }
  return (
    <>
      <PageHeader title="Import from Toggl" />
      <div className="flex max-w-4xl flex-col gap-4">{content}</div>
    </>
  );
}

function peopleCount(result: ImportResult) {
  const count = new Set(result.batches.map((batch) => batch.sheetId)).size;
  return some(count, "person", "people");
}

function Choose({ onChoose }: { onChoose: (selection: Selection) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  async function read(files: File[]) {
    if (!files.length || reading) return;
    setReading(true);
    setError("");
    try {
      const texts = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          text: await file.text(),
        })),
      );
      onChoose({ id: crypto.randomUUID(), files: texts });
    } catch (cause) {
      console.error("Time Tracking: no files", cause);
      setError("We couldn’t open the files. Choose them again.");
      setReading(false);
    }
  }
  const { dragProps, isDragOver } = useEditorFileDrop({
    accept: [".csv"],
    onFiles: (files) => void read(files),
  });
  return (
    <section className="tt-card grid items-center gap-5 p-5 md:grid-cols-2!">
      <input
        ref={input}
        hidden
        type="file"
        multiple
        accept=".csv,text/csv"
        aria-label="Toggl CSV files"
        onChange={(event) => {
          void read(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 hover:border-tt-pink! ${isDragOver ? "border-tt-pink" : "border-tt-edge"}`}
        disabled={reading}
        {...dragProps}
        onClick={() => input.current?.click()}
      >
        <Upload aria-hidden size={24} />
        <span className="font-semibold">Choose files</span>
        <span className="text-sm text-tt-muted">
          or drop one or more CSV files here
        </span>
      </button>
      <div className="space-y-3 text-sm">
        <h2 className="font-semibold">Where to find them in Toggl</h2>
        <p>
          Reports → Detailed → Export → CSV
          <br />
          <span className="text-tt-muted">Choose up to a year.</span>
        </p>
        <p>
          On the free plan: Settings → Data export → Time entries
          <br />
          <span className="text-tt-muted">Export one year at a time.</span>
        </p>
      </div>
      {reading && <p role="status">Reading files…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function Check({
  selection,
  writable,
  onBack,
  onImport,
}: {
  selection: Selection;
  writable: boolean;
  onBack: () => void;
  onImport: (plan: ImportPlan) => void;
}) {
  const workspace = useWorkspace();
  const me = useMe();
  const sheets = useSheets();
  const [zone, setZone] = useState(here);
  const [order, setOrder] = useState<DateOrder>();
  const [chosen, setChosen] = useState(new Map<string, string>());
  const { rows, issues, refused, needsOrder } = useMemo(
    () => readToggl(selection.files, zone, order),
    [selection, zone, order],
  );
  const team = useMemo(() => teamOf(workspace), [workspace]);
  const people = useMemo(() => matchPeople(rows, team, me), [rows, team, me]);
  const owners = useMemo(
    () =>
      new Map(
        people.map((person) => [
          person.id,
          chosen.get(person.id) ?? person.address,
        ]),
      ),
    [people, chosen],
  );
  const plan = useMemo(
    () => planImport(rows, workspace, sheets, owners, selection.id),
    [rows, workspace, sheets, owners, selection.id],
  );
  const summary = useMemo(() => {
    if (!rows.length) return "";
    let from = rows[0].start,
      to = rows[0].end;
    for (const row of rows) {
      if (row.start < from) from = row.start;
      if (row.end > to) to = row.end;
    }
    const day = new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
      dateStyle: "medium",
    });
    return `${countOf(rows.length)} · ${formatDuration(totalSeconds(rows))} hours · ${day.format(new Date(from))} – ${day.format(new Date(to))}`;
  }, [rows, zone]);
  return (
    <>
      <section className="tt-card flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Check your time</h2>
          <button type="button" className="tt-link" onClick={onBack}>
            Choose other files
          </button>
        </div>
        {refused.map(({ file, reason }) => (
          <p key={file} role="alert" className="wrap-anywhere">
            <span className="font-medium">{file}</span>
            <br />
            {reason}
          </p>
        ))}
        {summary && <p>{summary}</p>}
        {(rows.length > 0 || needsOrder) && (
          <div className="grid gap-3 sm:grid-cols-2!">
            <label className="tt-field">
              Time zone of the export
              <select
                className="tt-input"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              >
                {zones.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            {needsOrder && (
              <label className="tt-field">
                Order of day and month
                <select
                  className="tt-input"
                  value={order ?? ""}
                  onChange={(e) => setOrder(e.target.value as DateOrder)}
                >
                  <option value="" disabled>
                    Choose the date order
                  </option>
                  <option value="day">Day first · 31/12/2025</option>
                  <option value="month">Month first · 12/31/2025</option>
                </select>
              </label>
            )}
          </div>
        )}
        {!rows.length && !refused.length && !(needsOrder && !order) && (
          <p>No time entries could be read.</p>
        )}
      </section>
      {people.length > 0 && (
        <section className="tt-card">
          <Pages items={people} unit="people">
            {(visible) => (
              <div className="overflow-x-auto">
                <table className="tt-table">
                  <thead>
                    <tr>
                      <th>Person</th>
                      <th className="tt-wide" data-number>
                        Entries
                      </th>
                      <th className="tt-wide" data-number>
                        Hours
                      </th>
                      <th>Whose time is this?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(({ id, name, email, entries }) => (
                      <tr key={id}>
                        <td className="wrap-anywhere">
                          <div className="font-medium">{name || "Unnamed"}</div>
                          <div className="text-xs text-tt-muted">{email}</div>
                          <div className="mt-1 text-xs md:hidden!">
                            {countOf(entries.length)} ·{" "}
                            {formatDuration(totalSeconds(entries))}
                          </div>
                        </td>
                        <td className="tt-wide" data-number>
                          {number(entries.length)}
                        </td>
                        <td className="tt-wide" data-number>
                          {formatDuration(totalSeconds(entries))}
                        </td>
                        <td className="w-40 md:w-60!">
                          <select
                            aria-label={`Whose time is this? ${name} ${email}`}
                            className="tt-input w-full"
                            value={owners.get(id)}
                            onChange={(e) =>
                              setChosen(new Map(chosen).set(id, e.target.value))
                            }
                          >
                            <option value="">Leave out</option>
                            {team.map((member) => (
                              <option
                                key={member.address}
                                value={member.address}
                              >
                                {member.name}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Pages>
          <p className="p-4 text-sm text-tt-muted">
            Someone missing?{" "}
            <Link href="/team" className="tt-link">
              Add them on the Team page first.
            </Link>
          </p>
        </section>
      )}
      {(rows.length > 0 || issues.length > 0) && (
        <section className="tt-card flex flex-col gap-3 p-4 wrap-anywhere">
          <NewNames items={plan.clients} label="clients" />
          <NewNames items={plan.projects} label="projects" />
          {rows.length > 0 && (
            <p>
              {number(plan.duplicates)} already here or repeated ·{" "}
              {number(plan.omitted)} left out
            </p>
          )}
          {issues.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium">
                Couldn’t read {some(issues.length, "line")}
              </summary>
              <Pages items={issues} unit="problems">
                {(visible) =>
                  visible.map(({ file, line, reason }, i) => (
                    <p key={i} className="mt-2 text-sm">
                      {file}, line {line} · {reason}
                    </p>
                  ))
                }
              </Pages>
            </details>
          )}
          {plan.entries.length > 0 && (
            <>
              <h3 className="font-semibold">
                First entries in your local time · {here}
              </h3>
              {plan.entries.slice(0, 3).map(({ entry, owner, project }) => (
                <div key={entry.id} className="text-sm">
                  <p>
                    {owner.name} · {new Date(entry.start).toLocaleString()} –{" "}
                    {new Date(entry.end).toLocaleString()}
                  </p>
                  <p className="line-clamp-2 text-tt-muted">
                    {[
                      project,
                      entry.description,
                      ...entry.tags,
                      entry.billable ? "Billable" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              ))}
            </>
          )}
          <button
            type="button"
            className="tt-btn-primary self-start"
            disabled={!writable || !plan.entries.length}
            onClick={() => onImport(plan)}
          >
            Import {countOf(plan.entries.length)}
          </button>
        </section>
      )}
    </>
  );
}

function NewNames({
  items,
  label,
}: {
  items: readonly { name: string }[];
  label: string;
}) {
  if (!items.length) return null;
  const title = `New ${label} · ${number(items.length)}`;
  const names = (list: typeof items) =>
    list.map((item) => item.name).join(", ");
  return items.length <= 5 ? (
    <p>
      {title} — {names(items)}
    </p>
  ) : (
    <details>
      <summary className="cursor-pointer font-medium">{title}</summary>
      <Pages items={items} unit={label}>
        {names}
      </Pages>
    </details>
  );
}

function Pages<T>({
  items,
  unit,
  children,
}: {
  items: readonly T[];
  unit: string;
  children: (items: readonly T[]) => ReactNode;
}) {
  const [page, setPage] = useState(0);
  const count = Math.ceil(items.length / 10);
  const current = Math.min(page, count - 1);
  return (
    <>
      {children(items.slice(current * 10, current * 10 + 10))}
      {count > 1 && (
        <div className="flex items-center justify-end gap-2 p-2 text-sm">
          <Stepper
            unit={unit}
            onStep={(by) => setPage((current + by + count) % count)}
          >
            {current + 1} of {count}
          </Stepper>
        </div>
      )}
    </>
  );
}
