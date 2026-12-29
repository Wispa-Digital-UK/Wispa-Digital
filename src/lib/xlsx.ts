import { strToU8, zipSync } from "fflate";
import type { HiringReport, ReportCell, ReportTable, Sheet, SheetCell } from "@/types/reports";

/*
 * A small Excel writer. Text always goes in as text, never as a formula, so nothing a candidate writes can run.
 */

const MAX_TEXT = 32_767;
const styles: Record<SheetCell["style"], number> = { text: 0, header: 1, title: 2, percent: 3, bold: 4 };

/** Safe inside XML: control characters Excel refuses are dropped. */
const xml = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .toWellFormed()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** 0 is A, 26 is AA. */
export const columnName = (index: number): string => (index >= 26 ? columnName(Math.floor(index / 26) - 1) : "") + String.fromCharCode(65 + (index % 26));

function cellXml(cell: SheetCell | null, row: number, column: number): string {
  if (!cell || cell.value === null || cell.value === "") return "";
  const at = `r="${columnName(column)}${row + 1}" s="${styles[cell.style]}"`;
  if (typeof cell.value === "number") return `<c ${at}><v>${cell.value}</v></c>`;
  const value = typeof cell.value === "boolean" ? (cell.value ? "✓" : "✗") : cell.value.slice(0, MAX_TEXT);
  return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}

function sheetXml({ widths, rows, freeze }: Sheet, first: boolean): string {
  const pane = freeze
    ? `<pane${freeze.columns ? ` xSplit="${freeze.columns}"` : ""}${freeze.rows ? ` ySplit="${freeze.rows}"` : ""} topLeftCell="${columnName(freeze.columns)}${freeze.rows + 1}" activePane="${freeze.columns ? (freeze.rows ? "bottomRight" : "topRight") : "bottomLeft"}" state="frozen"/>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${first ? ' tabSelected="1"' : ""}>${pane}</sheetView></sheetViews><cols>${widths
    .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
    .join("")}</cols><sheetData>${rows.map((row, index) => `<row r="${index + 1}">${row.map((cell, column) => cellXml(cell, index, column)).join("")}</row>`).join("")}</sheetData></worksheet>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9F2F0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`;

/** The sheets as an .xlsx file. */
export function workbook(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const rels = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files: Record<string, string> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
      .map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join("")}</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rels}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rels}"><sheets>${sheets
      .map((sheet, index) => `<sheet name="${xml(sheet.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`)
      .join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
      .map((_, index) => `<Relationship Id="rId${index + 1}" Type="${rels}/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`)
      .join("")}<Relationship Id="rId${sheets.length + 1}" Type="${rels}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": STYLES,
    ...Object.fromEntries(sheets.map((sheet, index) => [`xl/worksheets/sheet${index + 1}.xml`, sheetXml(sheet, index === 0)])),
  };
  return new Uint8Array(zipSync(Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)]))));
}

const bold = (value: ReportCell): SheetCell => ({ value, style: "bold" });

const headerOf = (table: ReportTable): SheetCell[] => table.columns.map((column) => ({ value: column.label, style: "header" }));

const bodyOf = (table: ReportTable): SheetCell[][] => table.rows.map((row) => row.map((value, index) => ({ value, style: table.columns[index].kind === "percent" ? "percent" : "text" })));

const widthsOf = (table: ReportTable): number[] =>
  table.columns.map(({ label, kind, long }) => (long ? 48 : kind === "tick" ? 12 : kind === "text" ? Math.min(32, Math.max(18, label.length + 2)) : Math.min(16, Math.max(8, label.length + 2))));

/** The five sheets of a job's report, in the workbook's order. */
export function reportSheets({ title, subtitle, summary, evaluation, matrix, rubric, duplicates }: HiringReport): Sheet[] {
  const { metrics, top } = summary;
  // The summary's two tables sit side by side from row 5, starting in columns B and F.
  const left = [headerOf(metrics), ...bodyOf(metrics)];
  const right = [[{ value: "Top 10 candidates (shortlist priority)", style: "bold" } satisfies SheetCell], headerOf(top), ...bodyOf(top)];
  const beside = Array.from({ length: Math.max(left.length, right.length) }, (_, index) => [null, ...(left[index] ?? [null, null, null]), null, ...(right[index] ?? [])]);
  return [
    { name: "Summary", widths: [3, 34, 12, 12, 3, 8, 28, 10, 32, 60], rows: [[], [null, { value: title, style: "title" }], [null, { value: subtitle, style: "text" }], [], ...beside] },
    { name: "Candidate Evaluation", widths: widthsOf(evaluation), rows: [headerOf(evaluation), ...bodyOf(evaluation)], freeze: { rows: 1, columns: 2 } },
    { name: "JD Skill Matrix", widths: widthsOf(matrix), rows: [headerOf(matrix), ...bodyOf(matrix)], freeze: { rows: 1, columns: 2 } },
    {
      name: "Scoring Rubric",
      widths: [36, 14, 100],
      rows: [
        headerOf(rubric.categories),
        ...rubric.categories.rows.map((row) => row.map((value): SheetCell => (row[0] === "TOTAL" ? bold(value) : { value, style: "text" }))),
        [],
        headerOf(rubric.rules),
        ...bodyOf(rubric.rules),
        [],
        [bold("Notes"), null, { value: rubric.notes, style: "text" }],
      ],
      freeze: { rows: 1, columns: 0 },
    },
    {
      name: "Duplicates Log",
      widths: [28, 32, 36, 48],
      rows: [headerOf(duplicates), ...(duplicates.rows.length ? bodyOf(duplicates) : [[{ value: "Nobody sent more than one CV", style: "text" } satisfies SheetCell]])],
      freeze: { rows: 1, columns: 0 },
    },
  ];
}
