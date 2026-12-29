export const PROJECT_COLORS: [name: string, value: string][] = [
  ["Pink", "#e57cd8"],
  ["Purple", "#a855f7"],
  ["Indigo", "#6366f1"],
  ["Blue", "#3b82f6"],
  ["Teal", "#14b8a6"],
  ["Green", "#22c55e"],
  ["Yellow", "#eab308"],
  ["Orange", "#f97316"],
  ["Red", "#ef4444"],
  ["Brown", "#a16207"],
];

/** For what has no colour of its own, such as time without a project. */
export const NEUTRAL = "#8f8596";

/** The colour used least so far, so a new project looks different from the others. */
export function nextColor(projects: readonly { color: string }[]): string {
  const used = (color: string) =>
    projects.filter((p) => p.color === color).length;
  return PROJECT_COLORS.map(([, value]) => value).reduce((least, color) =>
    used(color) < used(least) ? color : least,
  );
}

/** A colour for a name, the same every time; as #rrggbb, which a PDF reads, too. */
export function colorFor(name: string): string {
  let hue = 0;
  for (const letter of name) hue = (hue * 31 + letter.charCodeAt(0)) % 360;
  // hsl(hue 52% 45%)
  const part = (at: number) => {
    const k = (at + hue / 30) % 12;
    const light = 0.45 - 0.234 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(light * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}
