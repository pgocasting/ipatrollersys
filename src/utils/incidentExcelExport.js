// Excel export of incident reports in the "PGB X PNP INCIDENT REPORT" format:
// one sheet per month ("January 2026", "February 2026", …) with the columns
// WHAT | WHEN | WHERE | WHO | WHY | HOW | ACTION TAKEN and a dark-green header row.

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Column → incident field, with widths matching the Google Sheets template
const COLUMNS = [
  { header: "WHAT", width: 22, value: (i) => i.description },
  { header: "WHEN", width: 20, value: (i) => i.date },
  { header: "WHERE", width: 18, value: (i) => i.location },
  { header: "WHO", width: 29, value: (i) => i.officer },
  { header: "WHY", width: 32, value: (i) => i.why },
  { header: "HOW", width: 32, value: (i) => i.how },
  { header: "ACTION TAKEN", width: 32, value: (i) => i.actionDescription || i.actionType },
];

const HEADER_GREEN = "FF38761D"; // Google Sheets "dark green 2"
const THIN = { style: "thin", color: { argb: "FF000000" } };
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

const hasDescription = (i) =>
  i.description && String(i.description).trim() !== "" && i.description !== "No description available";

/** Incidents filed under a month/year (same month/year fields the Incidents list filters on). */
export function incidentsForMonth(incidents, month, year) {
  return incidents.filter(
    (i) => hasDescription(i) && i.month === month && String(i.year ?? "") === String(year)
  );
}

// Order rows by the incident date (WHEN), then by when they were entered
function sortKey(i) {
  const cleaned = String(i.date || "")
    .replace(/\b(at\s+)?(about|around|on\s+or\s+about|reported\s+at)\b/gi, " ")
    .replace(/\bof\b/gi, " ")
    .replace(/(\d)(st|nd|rd|th)\b/gi, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const parsed = Date.parse(cleaned);
  if (!isNaN(parsed)) return parsed;
  const day = cleaned.match(/\b(\d{1,2})\b/);
  return (day ? Number(day[1]) : 99) * 86400000 + (Date.parse(i.createdAt || "") || 0) / 1e6;
}

function addMonthSheet(workbook, month, year, rows) {
  const sheet = workbook.addWorksheet(`${month} ${year}`, {
    views: [{ state: "frozen", ySplit: 1 }],
    properties: { defaultRowHeight: 15 },
  });
  sheet.columns = COLUMNS.map((c) => ({ width: c.width }));

  // Header row
  const header = sheet.addRow(COLUMNS.map((c) => c.header));
  header.height = 48;
  header.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_GREEN } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = BORDER;
  });

  // Data rows
  [...rows]
    .sort((a, b) => sortKey(a) - sortKey(b))
    .forEach((incident) => {
      const row = sheet.addRow(COLUMNS.map((c) => String(c.value(incident) ?? "").trim()));
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { name: "Arial", size: 10 };
        cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        cell.border = BORDER;
      });
    });
  return sheet;
}

/**
 * Build and download the workbook.
 * @param {Object[]} incidents  all incidents
 * @param {number|string} year
 * @param {string[]} months     month names to export, each becomes its own sheet
 * @returns {{ filename: string, sheets: number, rows: number }}
 */
export async function exportIncidentsByMonth(incidents, year, months) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "iPatroller";
  workbook.created = new Date();

  const ordered = MONTH_NAMES.filter((m) => months.includes(m));
  let rows = 0;
  ordered.forEach((month) => {
    const monthRows = incidentsForMonth(incidents, month, year);
    rows += monthRows.length;
    addMonthSheet(workbook, month, year, monthRows);
  });

  const allMonths = ordered.length === 12;
  const filename = allMonths || ordered.length > 1
    ? `PGB X PNP INCIDENT REPORT ${year}${allMonths ? "" : ` (${ordered.map((m) => m.slice(0, 3)).join(", ")})`}.xlsx`
    : `PGB X PNP INCIDENT REPORT - ${ordered[0]} ${year}.xlsx`;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { filename, sheets: ordered.length, rows };
}
