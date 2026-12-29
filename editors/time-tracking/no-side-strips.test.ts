// No strip down one side of a block, a row or a quote, in a colour other than
// its own: the owner's rule. What has a colour shows it in its tint, in an even
// border all round or as a dot.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const STRIPS = [
  // A border on one side, unless it is a hairline between two parts of a page.
  /\bborder-[lrse]\b(?!!? .*\bborder-tt-line\b)/,
  /\bborder-(?:left|right|inline)\b/,
  /\bborder(?:Left|Right|Inline)/,
  // A shadow inside that only goes sideways.
  /\binset[\s_]+-?[1-9]\d*px[\s_]+0/,
];

const stripsIn = (text: string) =>
  text.split("\n").filter((line) => STRIPS.some((strip) => strip.test(line)));

it("knows a strip from a line between two columns", () => {
  const strips = [
    'className="rounded border-l-2 px-1"',
    'className="border-s border-tt-accent ps-3"',
    "border-left: 3px solid;",
    "style={{ borderLeft: color }}",
    "box-shadow: inset 2px 0 0 var(--color-tt-accent);",
  ];
  expect(stripsIn(strips.join("\n"))).toEqual(strips);
  expect(stripsIn('className="relative border-l border-tt-line/60"')).toEqual(
    [],
  );
});

it("has none in the app", () => {
  const files = readdirSync(import.meta.dirname, {
    recursive: true,
    encoding: "utf8",
  }).filter((file) => /(?<!\.test)\.(?:tsx?|css)$/.test(file));
  expect(files).toContain("styles.css");
  const found = files.flatMap((file) =>
    stripsIn(readFileSync(join(import.meta.dirname, file), "utf8")).map(
      (line) => `${file}: ${line.trim()}`,
    ),
  );
  expect(found).toEqual([]);
});
