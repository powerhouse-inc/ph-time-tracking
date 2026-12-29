/** A report as a PDF file. Loaded when somebody asks for one: it is most of the app's size. */
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { Bar } from "../report.js";
import { formatDuration } from "../time.js";
import { BOLD, REGULAR } from "./fonts.js";

export interface PrintedRow {
  cells: string[];
  /** A dot before the first cell. */
  color?: string;
  /** Belongs to the row above it. */
  inner?: boolean;
}

export interface PrintedReport {
  /** The file's name, without its ending. */
  file: string;
  title: string;
  /** Whose time it is, when, and what was left out. */
  about: string[];
  stats: readonly (readonly [name: string, value: string])[];
  bars?: readonly Bar[];
  head: string[];
  /** How many of the first columns hold words; the others hold numbers. */
  words: number;
  rows: PrintedRow[];
  total: string[];
}

const PLUM = "#2c1338";
const MUTED = "#6c5f73";
const LINE = "#e2d9e5";
const PINK = "#e57cd8";
const PALE = "#e9ccea";
const EDGE = 40;
const CHART = 90;

/** What the font can't draw would come out as empty boxes. */
const printable = (text: string) =>
  text.replace(/\p{Emoji_Presentation}|\uFE0F|\u200D/gu, "").trim();

export function reportPdf(report: PrintedReport): jsPDF {
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  for (const [style, font] of [
    ["normal", REGULAR],
    ["bold", BOLD],
  ] as const) {
    pdf.addFileToVFS(`${style}.ttf`, font);
    pdf.addFont(`${style}.ttf`, "Noto", style);
  }
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const write = (
    text: string,
    x: number,
    y: number,
    size: number,
    {
      bold = false,
      color = PLUM,
      align = "left" as "left" | "right" | "center",
    },
  ) =>
    pdf
      .setFont("Noto", bold ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(color)
      .text(printable(text), x, y, { align, maxWidth: width - 2 * EDGE });

  pdf.setProperties({ title: report.title });
  pdf.setFillColor(PINK).rect(0, 0, width, 6, "F");
  let y = 52;
  write(report.title, EDGE, y, 20, { bold: true });
  for (const line of report.about) {
    y += 16;
    write(line, EDGE, y, 10, { color: MUTED });
  }

  y += 30;
  const wide = (width - 2 * EDGE) / report.stats.length;
  report.stats.forEach(([name, value], index) => {
    write(name, EDGE + index * wide, y, 8, { color: MUTED });
    write(value, EDGE + index * wide, y + 16, 13, { bold: true });
  });
  y += 36;

  if (report.bars) {
    drawBars(pdf, report.bars, y, width);
    y += CHART + 32;
  }

  autoTable(pdf, {
    startY: y,
    margin: { left: EDGE, right: EDGE, top: EDGE, bottom: 48 },
    theme: "plain",
    styles: {
      font: "Noto",
      fontSize: 9,
      textColor: PLUM,
      cellPadding: { vertical: 5, horizontal: 6 },
      lineColor: LINE,
      lineWidth: { bottom: 0.5 },
    },
    headStyles: { textColor: MUTED, fontSize: 8, fontStyle: "normal" },
    footStyles: { fontStyle: "bold" },
    showFoot: "lastPage",
    rowPageBreak: "avoid",
    head: [report.head],
    body: report.rows.map(({ cells }) => cells.map(printable)),
    foot: [report.total],
    didParseCell: ({ section, row, column, cell }) => {
      if (column.index >= report.words) cell.styles.halign = "right";
      const printed = section === "body" && report.rows[row.index];
      if (!printed) return;
      if (printed.inner) {
        cell.styles.textColor = MUTED;
        cell.styles.fontSize = 8;
      }
      if (column.index === 0 && (printed.color || printed.inner))
        cell.styles.cellPadding = { vertical: 5, right: 6, left: 18 };
    },
    didDrawCell: ({ section, row, column, cell }) => {
      const color = section === "body" && report.rows[row.index]?.color;
      if (color && column.index === 0)
        pdf.setFillColor(color).circle(cell.x + 9, cell.y + 10.5, 3, "F");
    },
  });

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    write(`Page ${page} of ${pages}`, width - EDGE, height - 24, 8, {
      color: MUTED,
      align: "right",
    });
    write(
      `Made on ${new Date().toLocaleDateString([], { dateStyle: "long" })}`,
      EDGE,
      height - 24,
      8,
      { color: MUTED },
    );
  }
  return pdf;
}

function drawBars(pdf: jsPDF, bars: readonly Bar[], top: number, page: number) {
  const most = Math.max(1, ...bars.map((bar) => bar.seconds));
  const step = (page - 2 * EDGE) / bars.length;
  const wide = Math.min(step * 0.7, 40);
  const every = Math.ceil(bars.length / 16);
  const floor = top + CHART;
  pdf
    .setDrawColor(LINE)
    .setLineWidth(0.5)
    .line(EDGE, floor, page - EDGE, floor);
  pdf.setFont("Noto", "normal").setFontSize(7).setTextColor(MUTED);
  bars.forEach(({ label, seconds, billable }, index) => {
    const x = EDGE + index * step + (step - wide) / 2;
    const all = (seconds / most) * (CHART - 12);
    const part = (billable / most) * (CHART - 12);
    if (seconds > 0)
      pdf.setFillColor(PALE).rect(x, floor - all, wide, all, "F");
    if (billable > 0)
      pdf.setFillColor(PINK).rect(x, floor - part, wide, part, "F");
    if (bars.length <= 12 && seconds > 0)
      pdf.text(formatDuration(seconds), x + wide / 2, floor - all - 4, {
        align: "center",
      });
    if (index % every === 0)
      pdf.text(label, x + wide / 2, floor + 11, { align: "center" });
  });
}

export const savePdf = (report: PrintedReport): void => {
  reportPdf(report).save(`${report.file}.pdf`);
};
