import { CalendarRange } from "lucide-react";
import { useState } from "react";
import { tagsIn } from "../lib/entries.js";
import {
  NO_FILTERS,
  PRESETS,
  rangeName,
  stepRange,
  type Filters,
  type Range,
  type Row,
} from "../lib/report.js";
import { colorFor } from "../lib/colors.js";
import { useCanManage, useWorkspace } from "../lib/space.js";
import { addDays, dayFromKey, localDayKey } from "../lib/time.js";
import { OptionList, type Option } from "./option-list.js";
import { MenuItem, Popover } from "./popover.js";
import { Stepper } from "./ui.js";

export function RangePicker({
  range,
  onPick,
}: {
  range: Range;
  onPick: (range: Range) => void;
}) {
  return (
    <Stepper unit="period" onStep={(by) => onPick(stepRange(range, by))}>
      <Popover
        label={`Period: ${rangeName(range)}`}
        className="tt-btn-ghost"
        trigger={
          <>
            <CalendarRange size={16} /> {rangeName(range)}
          </>
        }
      >
        {(close) => (
          <div className="w-64">
            <div className="grid grid-cols-2">
              {PRESETS.map((preset) => (
                <MenuItem
                  key={preset.name}
                  onPick={() => {
                    close();
                    onPick(preset.range(new Date()));
                  }}
                >
                  {preset.name}
                </MenuItem>
              ))}
            </div>
            <OwnRange
              range={range}
              onPick={(own) => {
                close();
                onPick(own);
              }}
            />
          </div>
        )}
      </Popover>
    </Stepper>
  );
}

function OwnRange({
  range,
  onPick,
}: {
  range: Range;
  onPick: (range: Range) => void;
}) {
  const [from, setFrom] = useState(localDayKey(range.from));
  const [last, setLast] = useState(localDayKey(addDays(range.to, -1)));
  const fine = !!from && !!last && from <= last;
  return (
    <form
      className="mt-1 grid grid-cols-2 gap-2 border-t border-tt-line p-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (fine)
          onPick({ from: dayFromKey(from), to: addDays(dayFromKey(last), 1) });
      }}
    >
      <label className="tt-field">
        From
        <input
          type="date"
          className="tt-input px-2!"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
      </label>
      <label className="tt-field">
        To
        <input
          type="date"
          className="tt-input px-2!"
          value={last}
          onChange={(e) => setLast(e.target.value)}
        />
      </label>
      <button
        type="submit"
        className="tt-btn-primary col-span-2"
        disabled={!fine}
      >
        Show these days
      </button>
    </form>
  );
}

type ListFilter = Exclude<keyof Filters, "billable">;

/** Which entries a report is about. */
export function ReportFilters({
  rows,
  filters,
  onChange,
}: {
  /** Everything the person may see, for what can be chosen. */
  rows: readonly Row[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  const { projects, clients } = useWorkspace();
  const canManage = useCanManage();
  const people = new Map(rows.map((row) => [row.owner, row.person]));
  const named = (items: readonly { id: string; name: string }[]) =>
    items.map(({ id, name, ...item }) => ({ key: id, name, ...item }));
  const lists: [key: ListFilter, name: string, options: Option[]][] = [
    ...(canManage
      ? [
          [
            "people",
            "Person",
            [...people].map(([key, name]) => ({
              key,
              name,
              color: colorFor(name),
            })),
          ] satisfies [ListFilter, string, Option[]],
        ]
      : []),
    [
      "clients",
      "Client",
      [...named(clients), { key: "", name: "Without a client" }],
    ],
    [
      "projects",
      "Project",
      [...named(projects), { key: "", name: "Without a project" }],
    ],
    [
      "tags",
      "Tag",
      [
        ...tagsIn([{ entries: rows }]).map((tag) => ({ key: tag, name: tag })),
        { key: "", name: "Without a tag" },
      ],
    ],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {lists.map(([key, name, options]) => {
        const chosen = filters[key];
        return (
          <Popover
            key={key}
            label={`Filter by ${name.toLowerCase()}`}
            className={`tt-btn-ghost font-medium! ${chosen.length ? "border-tt-accent! text-tt-accent!" : ""}`}
            trigger={
              <>
                {name}
                {chosen.length > 0 && ` · ${chosen.length}`}
              </>
            }
          >
            {() => (
              <OptionList
                label={`Find a ${name.toLowerCase()}`}
                options={options}
                chosen={chosen}
                onPick={(picked) =>
                  onChange({
                    ...filters,
                    [key]: chosen.includes(picked)
                      ? chosen.filter((other) => other !== picked)
                      : [...chosen, picked],
                  })
                }
              />
            )}
          </Popover>
        );
      })}
      <select
        className="tt-input"
        aria-label="Billable"
        value={filters.billable}
        onChange={(event) =>
          onChange({
            ...filters,
            billable: event.target.value as Filters["billable"],
          })
        }
      >
        <option value="all">All time</option>
        <option value="yes">Billable</option>
        <option value="no">Not billable</option>
      </select>
      {JSON.stringify(filters) !== JSON.stringify(NO_FILTERS) && (
        <button
          type="button"
          className="tt-btn"
          onClick={() => onChange(NO_FILTERS)}
        >
          Clear
        </button>
      )}
    </div>
  );
}
