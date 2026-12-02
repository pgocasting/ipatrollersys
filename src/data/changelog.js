// ─────────────────────────────────────────────────────────────────────────────
//  WHAT'S NEW / CHANGELOG
//  Add each new release at the TOP of this list (newest first).
//  The first entry is treated as the current system version everywhere
//  (sidebar badge, "What's new" dialog).
//
//  change types: "new" | "improved" | "fixed"
// ─────────────────────────────────────────────────────────────────────────────

export const CHANGELOG = [
  {
    version: "3.6.0",
    date: "2026-12-02",
    title: "New modern design",
    pages: ["general"],
    changes: [
      { pages: ["general", "commandcenter", "incidents", "ipatroller", "reports", "dashboard", "users", "logs", "settings"], type: "new", text: "Modern design across the whole system (computer and phone): blue gradient page headers, pill-shaped buttons, filled grey fields, borderless rounded cards, rounder popups, and the current page highlighted in the sidebar with a blue pill." },
      { pages: ["general", "commandcenter", "incidents", "ipatroller", "reports", "dashboard", "users", "logs", "settings"], type: "new", text: "On phones, a bar at the bottom of the screen switches pages in one tap (like a phone app). \"Menu\" opens Settings, What's new and Sign out." },
      { pages: ["general", "commandcenter", "incidents", "ipatroller", "reports", "dashboard", "users", "logs", "settings"], type: "improved", text: "On phones, popups slide up from the bottom with the buttons within thumb reach, and page headers are shorter." },
      { pages: ["general", "commandcenter", "incidents", "ipatroller", "reports", "dashboard", "users", "logs", "settings"], type: "improved", text: "Modern look on phones: a blue gradient header with rounded corners, a dark floating bottom bar where the current page shows as a white pill, pill-shaped buttons that press down when tapped, filled grey fields, borderless rounded cards and blurred popups." },
      { pages: ["commandcenter"], type: "new", text: "Command Center on phones: filters stay at the top, a \"Today\" button and a \"Hide empty days\" switch, clearly labelled entry fields, an \"Unsaved changes\" reminder next to Save data, and all other actions in the ⋯ menu." },
      { pages: ["ipatroller"], type: "new", text: "I-Patroller on phones: enter daily counts one day at a time (previous / next day) with a big number box per municipality; Criteria and Top performers show as cards." },
      { pages: ["incidents"], type: "new", text: "Incidents on phones: a floating \"+ Add report\" button, filters that stay at the top, easier incident cards with a ⋯ menu, and a bigger \"Paste report\" button." },
      { pages: ["reports"], type: "new", text: "Reports on phones: reports are listed like an app menu, with the report period at the top and previews shown as cards." },
      { pages: ["dashboard"], type: "improved", text: "Dashboard on phones: a shorter header, 2-column number tiles and big easy-to-tap lists." },
      { pages: ["users"], type: "new", text: "Users on phones: a floating \"+ Add user\" button and user cards with a ⋯ menu." },
      { pages: ["logs"], type: "improved", text: "Logs on phones: filters in a Filters panel and a \"Load more\" button." },
      { pages: ["settings", "general"], type: "improved", text: "Settings and Login are laid out like a phone app." },
    ],
  },
  {
    version: "3.5.0",
    date: "2026-12-02",
    title: "Works on mobile phones",
    pages: ["general"],
    changes: [
      { pages: ["general", "commandcenter", "incidents", "ipatroller", "reports", "dashboard", "users", "logs", "settings"], type: "improved", text: "The whole system fits phone screens: pages never scroll sideways, popups fit the screen, and tapping a field no longer zooms in on iPhones." },
      { pages: ["commandcenter"], type: "new", text: "On phones the Weekly Report shows each entry as a card (barangay, concern, count, remarks, photos) with a floating \"Save data\" button." },
      { pages: ["commandcenter"], type: "improved", text: "Shorter tab names on phones (Weekly, Barangays, Concerns), and the toolbar, Concern Types and Barangay Management fit small screens." },
      { pages: ["commandcenter"], type: "fixed", text: "Help & Guide now explains that changes also save automatically a few seconds after you stop typing." },
      { pages: ["incidents"], type: "improved", text: "Incidents on phones: filters, pagination (\"Page X of Y\"), Add / Edit / View report and Summary insights fit the screen." },
      { pages: ["ipatroller"], type: "improved", text: "I-Patroller on phones: easier-to-tap daily count boxes, a narrower municipality column, and Top Performers fits the screen." },
      { pages: ["reports"], type: "improved", text: "Reports on phones: cards, tables and report popups fit the screen; tables scroll inside their own box." },
      { pages: ["users"], type: "new", text: "Users on phones: each user shows as a card with Modify and Terminate buttons." },
      { pages: ["logs"], type: "new", text: "Logs on phones: each log entry shows as an easy-to-read card." },
      { pages: ["general"], type: "improved", text: "Login, Settings, What's new and the photo viewer fit small phones; the full-screen photo view uses the whole screen." },
    ],
  },
  {
    version: "3.4.4",
    date: "2026-12-02",
    title: "New look for Top Performers",
    pages: ["ipatroller"],
    changes: [
      { type: "improved", text: "Top Performers ranking redesigned: blue title band, dark table header, gold / silver / bronze ranks and the #1 municipality highlighted." },
      { type: "improved", text: "Solid colours for status (Outstanding, Very Satisfactory, Satisfactory, Good, Needs Improvement) and for each district." },
      { type: "new", text: "Performance shows a coloured bar next to the percentage, and a colour legend explains each status." },
      { type: "improved", text: "\"How is the ranking computed?\" is now a short section you can open when needed." },
      { type: "improved", text: "Export Image uses the new design." },
    ],
  },
  {
    version: "3.4.3",
    date: "2026-12-02",
    title: "Solid status colours",
    pages: ["ipatroller", "reports"],
    changes: [
      { type: "improved", text: "Active, Warning and Inactive labels now use solid colours (green, yellow, red with white text) so they are easier to see." },
    ],
  },
  {
    version: "3.4.2",
    date: "2026-12-02",
    title: "Account settings for Command Center users",
    pages: ["commandcenter", "settings"],
    changes: [
      { type: "new", text: "Command Center users can open \"Account settings\" in the sidebar to change their display name and password — a simple page with no photo upload." },
      { type: "fixed", text: "Clicking Settings in the sidebar no longer just sends Command Center users back to the Command Center." },
      { type: "improved", text: "The account page has a \"Back to Command Center\" button, and the Settings button is highlighted while you are on it." },
    ],
  },
  {
    version: "3.4.1",
    date: "2026-12-02",
    title: "Cleaner Concern Types tab",
    pages: ["commandcenter"],
    changes: [
      { type: "improved", text: "Concern Types tab redesigned: a summary at the top, the list on the left and the \"Add concern types\" form on the right." },
      { type: "new", text: "Search box to find a concern type quickly, and a simple sort (Name A–Z, Z–A, Newest, Oldest)." },
      { type: "improved", text: "Your municipality's concern types show as one simple list; the form shows which municipality you are adding to and how many will be added." },
      { type: "improved", text: "Select concern types with the checkboxes; Edit appears in a bar above the list once something is selected." },
      { pages: ["commandcenter"], type: "improved", text: "Administrators: municipalities show as chips with their number of concern types — click one to show only that municipality." },
    ],
  },
  {
    version: "3.4.0",
    date: "2026-12-02",
    title: "Easier weekly report",
    pages: ["commandcenter"],
    changes: [
      { type: "improved", text: "Weekly report is grouped by week, with each week's number of entries and total cases." },
      { type: "improved", text: "Only the week of the date can be filled in (highlighted); the other weeks show a dash. Numbers already saved under another week are still shown so nothing is lost." },
      { type: "improved", text: "Full barangay names are visible — the Barangay column is wider and the Concern type column narrower." },
      { type: "improved", text: "Days without entries take one short row with an \"Add entry\" button; \"Add entry\" for busy days sits under the date." },
      { type: "improved", text: "Dates show as \"Dec 1 · Mon\" with a Today marker; the remove button moved to the end of each row." },
      { type: "improved", text: "Photos column shows how many photos an entry has, and Remarks shows a hint of what to write." },
    ],
  },
  {
    version: "3.3.3",
    date: "2026-12-02",
    title: "New Help & Guide",
    pages: ["commandcenter"],
    changes: [
      { type: "improved", text: "Help & Guide redesigned: a 3-step summary (Fill in, Add photos, Save data), a numbered step-by-step guide and a section on before & after photos." },
      { type: "improved", text: "The guide matches the current Command Center: Save data, Upload, drag & drop photos, Concern Types, Top Performers rank and the Tools menu (administrators)." },
      { type: "fixed", text: "Help & Guide now shows in the sidebar for every Command Center user, including when the sidebar is collapsed." },
    ],
  },
  {
    version: "3.3.2",
    date: "2026-12-02",
    title: "What's new per page",
    pages: ["general"],
    changes: [
      { type: "improved", text: "\"What's new\" now shows only the updates for the page you are on — e.g. in Command Center you only see Command Center updates." },
      { type: "improved", text: "The red dot on What's new only appears when the page you are on has a new update." },
      { type: "new", text: "Administrators can switch to \"All updates\" to see every change, labelled with the page it belongs to." },
    ],
  },
  {
    version: "3.3.1",
    date: "2026-12-02",
    title: "Redesigned before & after photos",
    pages: ["commandcenter"],
    changes: [
      { type: "improved", text: "Command Center: the before & after photos window is wider, with one scroll area and the header and buttons always visible." },
      { type: "improved", text: "Photos show as even thumbnails with a small \"Add\" tile; each set shows how many before and after photos it has." },
      { type: "new", text: "Drag and drop images onto the Before or After box to add them." },
      { type: "improved", text: "Shows the barangay and date of the entry, marks photos that are not saved yet as \"New\", and \"Add another photo set\" sits under the sets." },
      { type: "fixed", text: "Picking the same photo again after removing it now works." },
      { type: "improved", text: "Viewing before & after photos: barangay, date and concern type at the top, Before and After side by side, and Action taken below — all in one scroll." },
      { type: "improved", text: "Photos are shown whole (not cropped) so the time stamp and location on the photo stay readable; thumbnails let you jump between photos." },
      { type: "fixed", text: "Full-screen photo view now covers the whole screen, with arrow keys to move between photos." },
    ],
  },
  {
    version: "3.3.0",
    date: "2026-12-02",
    title: "Monthly Excel export",
    pages: ["incidents"],
    changes: [
      { type: "new", text: "Incidents: \"Export Excel (monthly sheets)\" in View options — same format as the PGB X PNP INCIDENT REPORT sheet (WHAT, WHEN, WHERE, WHO, WHY, HOW, ACTION TAKEN with the green header)." },
      { type: "new", text: "Pick the year and one or more months, or \"All months\" for one file with a sheet per month (January 2026 … December 2026)." },
      { type: "improved", text: "Each month shows how many reports it has before exporting; rows are ordered by the incident date." },
      { type: "improved", text: "Redesigned incidents table: Incident (department + what), When, Where, Who and Action taken columns, compact rows, colour-coded departments and row numbers." },
      { type: "improved", text: "Click anywhere on a row to open the report; Export Excel and Add report buttons sit on top of the table." },
      { type: "improved", text: "On phones the incidents list shows as easy-to-read cards." },
      { type: "fixed", text: "The \"Officer\" / \"Reporting officer\" label is now \"Who\" everywhere (table, view, edit and exports), matching the report format." },
      { type: "fixed", text: "Editing a report keeps the line breaks in Who; view details shows paragraphs as written." },
    ],
  },
  {
    version: "3.2.4",
    date: "2026-12-02",
    title: "See the last report you entered",
    pages: ["incidents"],
    changes: [
      { type: "new", text: "Incidents: \"Last added\" button lists the last 5 reports entered (from any month) — click one to open it." },
      { type: "new", text: "The most recently entered report is highlighted in the list with a \"Last added\" badge and how long ago it was entered." },
      { type: "improved", text: "The incidents list now shows the newest entered reports first." },
      { type: "improved", text: "After saving, a message shows which month the report was filed under, with a View button." },
      { type: "improved", text: "View incident details shows when the report was entered." },
    ],
  },
  {
    version: "3.2.3",
    date: "2026-12-02",
    title: "Cleaner Add report form and smarter paste",
    pages: ["incidents"],
    changes: [
      { type: "improved", text: "Add new action report is organised into Incident details, Action taken and Other information cards, with What, Who, Why and How in a clear order." },
      { type: "improved", text: "Paste from Viber fills the form even when the report is incomplete or has no labels — date, barangay, names and action are picked out of the text." },
      { type: "new", text: "Tagalog labels (ANO, KAILAN, SAAN, SINO, BAKIT, PAANO) and labels like VICTIM, SUSPECT, DATE AND TIME OF INCIDENT and PLACE OF INCIDENT are recognised." },
      { type: "new", text: "Required fields still empty after a paste are highlighted and listed as \"Still needed\"; Save checks them first." },
      { type: "fixed", text: "Pasting a new report replaces the whole form, so details from an earlier paste no longer mix into the new one." },
      { type: "fixed", text: "\"When\" must contain a month and year, so every report is filed under the correct month." },
      { type: "fixed", text: "Each field now gets exactly what is under its label: HOW keeps all its paragraphs, Action taken only holds ACTION TAKEN, and numbered lists in WHO (1., 2., A., B.) keep their numbers." },
      { type: "fixed", text: "WHAT lines wrapped by Viber are joined back into one sentence." },
      { type: "fixed", text: "Pasting a whole report straight into a field (e.g. What) now splits it into every field instead of putting everything in that one box." },
      { type: "fixed", text: "Reports copied from Viber with hidden formatting characters (or without line breaks) are now split correctly instead of landing entirely in What." },
      { type: "fixed", text: "OPLAN GALUGAD reports are classified by the violation (e.g. Illegal Gambling) instead of always \"Other\"; citation tickets set Action type to Citation Issued." },
    ],
  },
  {
    version: "3.2.2",
    date: "2026-12-01",
    title: "Smarter Department field and Viber paste",
    pages: ["incidents"],
    changes: [
      { type: "new", text: "Incidents: Department is now a searchable dropdown — click to pick, type to filter, or type your own department." },
      { type: "new", text: "Department is detected automatically from the \"What\" field and shown as a Suggested option (e.g. a wanted-person arrest for carnapping suggests Carnapping)." },
      { type: "improved", text: "Paste from Viber fills Action taken even when the report has no ACTION TAKEN section, using the last paragraph of HOW (e.g. \"…under the custody of…\")." },
      { type: "improved", text: "Long \"Other (…)\" departments now show inside the box instead of a blank dropdown." },
      { type: "fixed", text: "Viber messages copied with paragraph breaks keep their paragraphs, so the signature and action paragraph are separated correctly." },
    ],
  },
  {
    version: "3.2.1",
    date: "2026-12-01",
    title: "Paste from Viber fixes",
    pages: ["incidents"],
    changes: [
      { type: "fixed", text: "Paste from Viber now works on the live site: messages copied with special line breaks are read correctly, so every field fills in." },
      { type: "improved", text: "Warrant of arrest / wanted person operations are classified as \"Other\" instead of a wrong department." },
      { type: "improved", text: "The signature at the end of a report (name and rank) goes to Other information as \"Reported by\" instead of inside How." },
    ],
  },
  {
    version: "3.2.0",
    date: "2026-12-01",
    title: "Paste incident reports from Viber",
    pages: ["incidents"],
    changes: [
      { type: "new", text: "Incidents: \"Paste from Viber\" in Add new action report — paste a WHAT / WHEN / WHERE / WHO / WHY / HOW / ACTION TAKEN message and every field fills in automatically." },
      { type: "new", text: "Also fills Assigned officer and Other information when the message includes them, plus municipality, district, action date, department and action type." },
      { type: "new", text: "New \"How\" field saved separately from Action taken; shown when viewing, editing and in Excel/CSV exports." },
      { type: "improved", text: "Who and How are now multi-line boxes, and pasted paragraphs keep their line breaks." },
      { type: "fixed", text: "Action type is no longer wrongly set to \"Mediation\" for words like \"immediately\"." },
    ],
  },
  {
    version: "3.1.2",
    date: "2026-12-01",
    title: "Cleaner Command Center toolbar",
    pages: ["commandcenter"],
    changes: [
      { type: "improved", text: "Command Center filters (month, year, barangay, search) now sit in one compact row." },
      { type: "improved", text: "Import Excel, Duplicate, Save all months and Clear data are grouped in a new Tools menu." },
      { type: "improved", text: "A \"Save all months\" reminder button appears after importing an Excel file." },
      { type: "improved", text: "Smaller, compact Action Taken card." },
    ],
  },
  {
    version: "3.1.1",
    date: "2026-12-01",
    title: "New login page",
    pages: ["general"],
    changes: [
      { type: "improved", text: "Redesigned login page: full-screen brand background with a centered sign-in card that fits every screen size." },
      { type: "improved", text: "Bigger logo, larger input fields and a larger Sign in button for easier use." },
    ],
  },
  {
    version: "3.1.0",
    date: "2026-12-01",
    title: "Top Performers rank in Command Center",
    pages: ["commandcenter"],
    changes: [
      { type: "new", text: "Command Center shows each municipality's Top Performers rank (#1–#12) on its button, based on the selected month and year." },
      { type: "new", text: "The selected municipality shows a \"Rank #N of 12\" badge next to its name." },
      { pages: ["general"], type: "new", text: "\"What's new\" panel in the sidebar showing the system version and the history of updates." },
      { pages: ["commandcenter", "ipatroller"], type: "improved", text: "Command Center and I-Patroller now share the same ranking calculation, so the rank always matches the Top Performers list." },
      { pages: ["commandcenter", "ipatroller"], type: "improved", text: "Ranks refresh automatically after saving a weekly report." },
    ],
  },
  {
    version: "3.0.0",
    date: "2026-12-01",
    title: "Full system redesign",
    pages: ["general"],
    changes: [
      { type: "new", text: "New look for every page: Dashboard, I-Patroller, Command Center, Incidents, Reports, Users, Logs and Settings." },
      { type: "new", text: "Redesigned login page with a split-screen layout." },
      { pages: ["settings"], type: "new", text: "Settings now shows an account summary card (name, role, email, municipality)." },
      { type: "improved", text: "Popups now use consistent dialogs that close with Esc; forms with typed data ignore accidental outside clicks." },
      { type: "improved", text: "Search boxes have a clear button, filters use one segmented control, and empty lists show a friendly message." },
      { type: "improved", text: "Better mobile layout: tables scroll sideways and pages no longer overflow the screen." },
      { pages: ["dashboard"], type: "fixed", text: "Dashboard \"Refresh all\" now reloads every section." },
      { pages: ["commandcenter"], type: "fixed", text: "Command Center \"Clear barangays\" button works again." },
      { type: "fixed", text: "Buttons, badges and dropdown menus that were invisible or transparent now display correctly." },
      { pages: ["incidents"], type: "fixed", text: "Incidents PDF preview no longer crashes when opened." },
    ],
  },
  {
    version: "2.5.4",
    date: "2026-11-17",
    title: "Concern per municipality report",
    pages: ["reports"],
    changes: [
      { type: "new", text: "Reports: new \"Concern per municipality\" report with a downloadable infographic." },
    ],
  },
  {
    version: "2.5.3",
    date: "2026-10-21",
    title: "Dashboard and loading screen updates",
    pages: ["general"],
    changes: [
      { pages: ["dashboard"], type: "improved", text: "Updated Dashboard page." },
      { type: "improved", text: "All loading screens combined into one unified loading screen." },
      { pages: ["commandcenter"], type: "fixed", text: "Removed the false \"Could not load from Firestore\" warning when switching municipality tabs." },
    ],
  },
  {
    version: "2.5.2",
    date: "2026-10-12",
    title: "Action Taken accuracy",
    pages: ["commandcenter"],
    changes: [
      { pages: ["commandcenter", "ipatroller", "reports"], type: "improved", text: "Action Taken and performance figures match across pages for all future months and years (2026–2030+)." },
      { type: "improved", text: "Only new or modified entries are saved to the database, instead of re-saving everything." },
      { pages: ["ipatroller", "reports"], type: "fixed", text: "Top Performers, Criteria and Reports now read split weekly reports, fixing missing Action Taken counts." },
      { pages: ["commandcenter", "reports"], type: "fixed", text: "Dates are strictly filtered by month and year when counting Action Taken." },
      { type: "fixed", text: "Photo uploads no longer fail with an authorization error." },
    ],
  },
  {
    version: "2.5.1",
    date: "2026-08-27",
    title: "Photo upload reliability",
    pages: ["commandcenter"],
    changes: [
      { type: "fixed", text: "Uploaded before/after photos stay saved after refreshing." },
      { type: "fixed", text: "Large weekly reports split across several documents now load correctly." },
    ],
  },
  {
    version: "2.5.0",
    date: "2026-07-30",
    title: "Cross-device saving",
    pages: ["commandcenter"],
    changes: [
      { type: "new", text: "Command Center \"Save Data\" button so changes are shared across devices." },
      { type: "improved", text: "The database is now the only source of truth — data looks the same on every device." },
      { type: "improved", text: "Help & Guide updated to explain the Save Data step." },
      { type: "fixed", text: "Before/after photos are kept when saving Command Center data." },
    ],
  },
];

export const CURRENT_RELEASE = CHANGELOG[0];
export const APP_VERSION = CURRENT_RELEASE.version;

/** "2026-12-01" → "Dec 1, 2026" */
export function formatReleaseDate(isoDate, options = { month: "short", day: "numeric", year: "numeric" }) {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", options);
}

// ─────────────────────────────────────────────────────────────────────────────
//  PER-PAGE "WHAT'S NEW"
//  Each release has `pages` (the pages its changes belong to); a change can override it
//  with its own `pages`. Page ids match the sidebar: dashboard, ipatroller, commandcenter,
//  incidents, reports, users, logs, settings. "general" = whole system (login, look, etc.).
//  Example:
//    { version: "3.4.0", date: "…", title: "…", pages: ["commandcenter"], changes: [
//        { type: "new", text: "…" },                                   // Command Center
//        { pages: ["reports"], type: "fixed", text: "…" },              // Reports only
//    ] }
// ─────────────────────────────────────────────────────────────────────────────

export const PAGE_LABELS = {
  dashboard: "Dashboard",
  ipatroller: "I-Patroller",
  commandcenter: "Command Center",
  incidents: "Incidents",
  reports: "Reports",
  users: "Users",
  logs: "Logs",
  settings: "Settings",
  general: "Whole system",
};

/** Pages a change belongs to (its own `pages`, else its release's). */
export function changePages(change, release) {
  return change.pages || release.pages || ["general"];
}

/**
 * Releases with only the changes for one page (releases without any are left out).
 * Pass no page (or "all") for the full changelog.
 */
export function releasesForPage(page) {
  if (!page || page === "all") return CHANGELOG;
  return CHANGELOG
    .map((release) => ({
      ...release,
      changes: release.changes.filter((change) => changePages(change, release).includes(page)),
    }))
    .filter((release) => release.changes.length > 0);
}

/** Newest version that changed something on this page ("" when none). */
export function latestVersionForPage(page) {
  return releasesForPage(page)[0]?.version || "";
}
