import { ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  formatAmount,
  groupsOf,
  GROUPINGS,
  statsOf,
  sumOf,
  WITHIN,
  type Group,
  type Grouping,
  type Row,
} from "../lib/report.js";
import { useRights } from "../lib/space.js";
import { formatDuration, percent } from "../lib/time.js";
import { Donut } from "./charts.js";
import { Dot, Segments } from "./ui.js";

/** The currency amounts are shown in; undefined for someone who doesn't see them. */
export type Money = { money: string | undefined };

export function Stats({ rows, money }: { rows: readonly Row[] } & Money) {
  return (
    <dl className="tt-card mb-4 grid grid-cols-2 gap-x-4 gap-y-3 p-4 md:flex! md:justify-between!">
      {statsOf(rows, money).map(([name, value]) => (
        <div key={name}>
          <dt className="text-xs text-tt-muted">{name}</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const NAMES = Object.fromEntries(GROUPINGS);

export function Breakdown({
  rows,
  by,
  onGroup,
  money,
}: {
  rows: readonly Row[];
  by: Grouping;
  onGroup: (by: Grouping) => void;
} & Money) {
  const { manages } = useRights();
  const groups = groupsOf(rows, by);
  const { seconds, amount } = sumOf(rows);
  return (
    <section className="tt-card" aria-label="Where the time went">
      <div className="border-b border-tt-line p-3">
        <Segments
          label="Group by"
          options={GROUPINGS.filter(([key]) => manages || key !== "person")}
          value={by}
          onPick={onGroup}
        />
      </div>
      <div className="grid items-start md:grid-cols-[16rem_1fr]!">
        <div className="p-5">
          <Donut groups={groups} seconds={seconds} />
        </div>
        <div className="min-w-0 overflow-x-auto md:border-l! md:border-tt-line!">
          <table className="tt-table">
            <thead>
              <tr>
                <th>{NAMES[by]}</th>
                <th data-number>Time</th>
                <th data-number>Share</th>
                {money && <th data-number>Amount</th>}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <GroupRows
                  key={`${by} ${group.key}`}
                  group={group}
                  within={WITHIN[by]}
                  whole={seconds}
                  money={money}
                />
              ))}
              <tr className="font-semibold">
                <td>Total</td>
                <td data-number>{formatDuration(seconds)}</td>
                <td data-number>100%</td>
                {money && <td data-number>{formatAmount(amount, money)}</td>}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function GroupRows({
  group,
  within,
  whole,
  money,
}: { group: Group; within: Grouping; whole: number } & Money) {
  const [open, setOpen] = useState(false);
  const numbers = ({ seconds, amount }: Group) => (
    <>
      <td data-number>{formatDuration(seconds)}</td>
      <td data-number className="text-tt-muted">
        {percent(seconds, whole)}
      </td>
      {money && <td data-number>{formatAmount(amount, money)}</td>}
    </>
  );
  return (
    <>
      <tr>
        <td className="px-2! py-1.5!">
          <button
            type="button"
            className="flex min-h-8 w-full min-w-40 items-center gap-2 rounded-md px-1 text-left font-medium hover:bg-tt-hover!"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <ChevronRight
              size={16}
              className={`flex-none text-tt-muted ${open ? "rotate-90" : ""}`}
            />
            <Dot color={group.color} />
            {group.name}
          </button>
        </td>
        {numbers(group)}
      </tr>
      {open &&
        groupsOf(group.rows, within).map((part) => (
          <tr key={part.key} className="bg-tt-page">
            <td className="pl-14!">{part.name}</td>
            {numbers(part)}
          </tr>
        ))}
    </>
  );
}
