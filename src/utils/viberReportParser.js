// Parse an incident / action report copied from Viber (or any chat) into
// Add-Incident form fields.
//
// Handles typical 5W1H report messages such as:
//   *WHAT:* Apprehension of illegal loggers
//   *WHEN:* December 1, 2026 at about 2:30 PM
//   *WHERE:* Brgy. Tuyo, Balanga City, Bataan
//   *WHO:* PG-ENRO personnel
//   *WHY:* Violation of PD 705
//   *HOW:* Conducted foot patrol
//   *ACTION TAKEN:* Suspects were arrested and brought to the station
//   *OTHER INFORMATION:* ...
// Labels may be bold (*...*), lowercase, have emoji/bullets in front, use ":" "-" or "=",
// or sit on their own line with the value on the next line(s).

const MUNICIPALITY_DISTRICT = {
  "Abucay": "1ST DISTRICT",
  "Orani": "1ST DISTRICT",
  "Samal": "1ST DISTRICT",
  "Hermosa": "1ST DISTRICT",
  "Balanga City": "2ND DISTRICT",
  "Pilar": "2ND DISTRICT",
  "Orion": "2ND DISTRICT",
  "Limay": "2ND DISTRICT",
  "Bagac": "3RD DISTRICT",
  "Dinalupihan": "3RD DISTRICT",
  "Mariveles": "3RD DISTRICT",
  "Morong": "3RD DISTRICT",
};

// label synonyms → internal key (longest/most specific first matters for matching)
const LABELS = [
  ["other", ["other information", "other informations", "other relevant information", "other info", "other details", "other matters", "others", "additional information", "additional info", "remarks", "remark", "notes", "note"]],
  ["assigned", ["assigned officer", "assigned officers", "officer assigned", "assigned personnel", "assigned investigator", "assigned to", "investigator on case", "investigator-on-case", "investigator on the case", "case investigator", "investigator", "ioc", "officer in charge", "officer-in-charge", "oic", "handling officer", "responding officer", "responding officers"]],
  ["action", ["actions taken", "action taken", "action/s taken", "actions undertaken", "action undertaken", "action done", "actions", "action"]],
  ["department", ["department", "dept", "office", "agency", "incident type", "type of incident", "nature of incident", "nature", "category", "type"]],
  ["when", ["date and time", "date & time", "date/time", "time and date", "when", "date", "time"]],
  ["where", ["where", "location", "place", "address", "area"]],
  ["who", ["who", "personnel involved", "personnel", "officer", "officers", "reported by", "involved", "suspect", "suspects"]],
  ["why", ["why", "reason", "cause", "violation"]],
  ["how", ["how", "method"]],
  ["what", ["what", "incident", "description", "details", "subject", "report"]],
  ["municipality", ["municipality", "town", "city"]],
  ["district", ["district"]],
  ["link", ["link", "url", "facebook link", "fb link", "post link"]],
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One regex that recognises "<label><sep><rest>" at the start of a (cleaned) line.
const LABEL_LOOKUP = [];
LABELS.forEach(([key, words]) => words.forEach((w) => LABEL_LOOKUP.push([w, key])));
LABEL_LOOKUP.sort((a, b) => b[0].length - a[0].length);
const LABEL_RE = new RegExp(
  `^(${LABEL_LOOKUP.map(([w]) => escapeRe(w).replace(/\s+/g, "\\s*")).join("|")})\\s*(?:[:：=\\-–—]+|$)\\s*(.*)$`,
  "i"
);

/** Remove Viber/WhatsApp formatting, emoji and bullets from the start of a line. */
function cleanLine(line) {
  return String(line)
    .replace(/[\u200B-\u200D\uFEFF]/g, "")            // zero-width chars
    .replace(/\uFE0F/g, "")                             // emoji variation selector
    .replace(/[*_~`]/g, "")                             // bold/italic/strike markers
    .replace(/^[\s\p{Extended_Pictographic}☀-➿•▪▫◦●○■□►▶➤→\-–—>]+/u, "") // emoji, bullets
    .replace(/^\d{1,2}[.)]\s+/, "")                     // "1. " numbering
    .trim();
}

function matchLabel(cleaned) {
  const m = cleaned.match(LABEL_RE);
  if (!m) return null;
  const rawLabel = m[1].toLowerCase().replace(/\s+/g, " ").trim();
  const entry = LABEL_LOOKUP.find(([w]) => w === rawLabel) ||
    LABEL_LOOKUP.find(([w]) => w.replace(/\s+/g, "") === rawLabel.replace(/\s+/g, ""));
  if (!entry) return null;
  const rest = m[2] || "";
  // A bare word like "Incident" or "Report" at the start of a sentence is not a label
  // unless it is followed by a separator or stands alone on the line.
  const hasSeparator = /^[^:：=\-–—]*[:：=\-–—]/.test(cleaned.slice(0, m[1].length + 3));
  if (!hasSeparator && rest) return null;
  return { key: entry[1], value: rest.trim() };
}

/** Find a municipality name in free text. Accepts "Balanga" without "City". */
export function detectMunicipality(text) {
  if (!text) return null;
  const t = text.toLowerCase();
  for (const muni of Object.keys(MUNICIPALITY_DISTRICT)) {
    const base = muni.toLowerCase().replace(/\s+city$/, "");
    if (new RegExp(`\\b${escapeRe(base)}\\b`).test(t)) {
      return { municipality: muni, district: MUNICIPALITY_DISTRICT[muni] };
    }
  }
  return null;
}

/**
 * Best-effort action type from the action-taken text.
 * Rules use word boundaries (\b) so e.g. "immediately" is NOT read as "mediation"
 * and "determine" is NOT read as "fine".
 */
export function detectActionType(text) {
  if (!text) return "";
  const t = text.toLowerCase();
  const rules = [
    [/\b(arrest(ed|ing)?|apprehend(ed|ing)?|nahuli|hinuli|inaresto)\b/, "Arrest Made"],
    [/\b(case\s+(was\s+)?filed|filed\s+(a\s+)?case|filing\s+of|complaint\s+filed|inquest)\b/, "Case Filed"],
    [/\bprosecutors?\b/, "Referred to Prosecutor"],
    [/\b(citations?|tickets?|ticketed|tov|traffic\s+violation\s+receipt|ovr)\b/, "Citation Issued"],
    [/\b(warning|warned|reprimand(ed)?|pinagsabihan)\b/, "Warning Issued"],
    [/\b(fined|fines?|penalt(y|ies)|multa)\b/, "Fine Imposed"],
    [/\b(mediat(ed|ion|ing)|settled|amicabl[ey]|areglo)\b/, "Mediation"],
    [/\bcommunity\s+service\b/, "Community Service"],
    [/\b(referred|turned\s+over|endorsed|coordinated\s+with)\b/, "Referred to Other Agency"],
    [/\b(investigat(e|ed|ion|ing|ions)|imbestiga\w*)\b/, "Investigation"],
    [/\b(follow[\s-]?up|monitor(ed|ing)?)\b/, "Follow-up Required"],
    [/\bdismiss(ed|al)?\b/, "Case Dismissed"],
  ];
  const hit = rules.find(([re]) => re.test(t));
  return hit ? hit[1] : "";
}

/**
 * Best-effort department / incident type from the WHAT text (falls back to the full message).
 * Only returns a value that exists in `incidentTypes`.
 */
/**
 * Department to SUGGEST in the dropdown. Same as detectIncidentType, but for warrant /
 * wanted-person operations (which are filed as "Other") it looks for the actual crime,
 * e.g. "Arrest of Most Wanted Person … for the crime of Carnapping" → "Carnapping".
 */
export function suggestIncidentType(whatText, incidentTypes = []) {
  const detected = detectIncidentType(whatText, "", incidentTypes);
  if (detected && detected !== "Other") return detected;
  const withoutWarrantWords = String(whatText || "").replace(
    /\b(most\s+wanted|wanted\s+persons?|warrants?\s+of\s+arrest|service\s+of\s+(a\s+)?warrant|oplan\s+galugad|manhunt)\b/gi,
    " "
  );
  const crime = detectIncidentType(withoutWarrantWords, "", incidentTypes);
  return crime && crime !== "Other" ? crime : "";
}

export function detectIncidentType(whatText, fullText = "", incidentTypes = []) {
  const pick = (...names) => names.find((n) => !incidentTypes.length || incidentTypes.includes(n)) || "";
  const classify = (text) => {
    if (!text) return "";
    const t = text.toLowerCase();
    const isVehicular = /\b(vehicular|vehicles?|motorcycles?|collision|collided|crash(ed)?|accident|bumped|sideswiped|traffic\s+incident|road\s+crash)\b/.test(t);
    if (isVehicular) {
      if (/\b(death|died|dead|fatal(ity|ities)?|killed|homicide)\b/.test(t)) return pick("Traffic Accident with Death");
      if (/\b(injur(y|ies|ed)|wounded|hurt|physical\s+injur)/.test(t)) return pick("Traffic Accident with Injury", "Traffic Accident with Personal Injury");
      if (/\b(damage\s+to\s+property|property\s+damage|damaged)\b/.test(t)) return pick("Traffic Accident with Property Damage");
      if (/\b(accident|collision|crash|incident)\b/.test(t)) return pick("Traffic Accident");
    }
    const rules = [
      // Warrant service / manhunt operations have no own department → "Other (…)"
      [/\b(wanted\s+persons?|most\s+wanted|warrants?\s+of\s+arrest|service\s+of\s+(a\s+)?warrant|oplan\s+galugad|manhunt)\b/, "Other"],
      [/\b(carnap\w*)\b/, "Carnapping"],
      [/\b(robbery|robbed|hold[\s-]?up)\b/, "Robbery"],
      [/\b(theft|stole|stolen|snatch\w*)\b/, "Theft"],
      [/\b(murder(ed)?)\b/, "Murder"],
      [/\b(homicide)\b/, "Homicide"],
      [/\b(suicide)\b/, "Suicide"],
      [/\b(rape)\b/, "Rape"],
      [/\b(kidnap\w*)\b/, "Kidnapping"],
      [/\b(illegal\s+drugs?|shabu|marijuana|dangerous\s+drugs?)\b/, "Illegal Drugs"],
      [/\b(illegal\s+gambling|gambling|tupada|sabong)\b/, "Illegal Gambling"],
      [/\b(firearms?|loose\s+firearms?|gun)\b/, "Illegal Firearms"],
      [/\b(domestic\s+violence|vawc)\b/, "Domestic Violence"],
      [/\b(assault(ed)?|mauling|stab(bed|bing)?|physical\s+injur\w*)\b/, "Assault"],
      [/\b(vandal\w*)\b/, "Vandalism"],
      [/\b(trespass\w*)\b/, "Trespassing"],
      [/\b(harass\w*)\b/, "Harassment"],
      [/\b(noise|videoke|karaoke)\b/, "Noise Complaint"],
      [/\b(fraud|estafa|scam)\b/, "Fraud"],
      [/\b(traffic\s+violation|no\s+helmet|no\s+license|reckless)\b/, "Traffic Violation"],
    ];
    const hit = rules.find(([re]) => re.test(t));
    return hit ? pick(hit[1]) : "";
  };
  return classify(whatText) || classify(fullText);
}

/** Match free text against a list of allowed options (case-insensitive). */
function matchOption(value, options) {
  if (!value || !options || !options.length) return "";
  const v = value.toLowerCase().trim();
  return options.find((o) => o.toLowerCase() === v) ||
    options.find((o) => v.includes(o.toLowerCase())) ||
    options.find((o) => o.toLowerCase().includes(v)) ||
    "";
}

/** Try to turn a "when" text into YYYY-MM-DD (for date inputs). */
export function toIsoDate(whenText) {
  if (!whenText) return "";
  const cleaned = whenText
    .replace(/\bat\s+(about|around)\b/gi, " ")
    .replace(/\b(more or less|mol|o['’]?clock)\b/gi, " ")
    .replace(/(\d)(st|nd|rd|th)\b/gi, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const candidates = [cleaned, cleaned.split(/[,@]| at /i).slice(0, 2).join(" ")];
  for (const c of candidates) {
    const d = new Date(c);
    if (!isNaN(d.getTime()) && d.getFullYear() > 2000) {
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${d.getFullYear()}-${mm}-${dd}`;
    }
  }
  return "";
}

/**
 * Parse pasted report text.
 * @param {string} text
 * @param {{ incidentTypes?: string[], actionTypes?: string[] }} options
 * @returns {{ fields: Object, detected: string[], unlabeled: boolean }}
 *   fields uses the Add-Incident form keys (description, date, location, officer, why,
 *   actionDescription, actionType, actionDate, followUpNotes, incidentType, municipality,
 *   district, link). Only detected keys are present.
 */
export function parseViberReport(text, { incidentTypes = [], actionTypes = [] } = {}) {
  // Normalise every kind of line break. Text copied from Viber/browsers on some devices uses
  // Unicode line/paragraph separators (U+2028/U+2029) instead of "\n" — without this the
  // whole message is read as one line and no labels are found.
  const raw = String(text || "")
    .replace(/\u2029/g, "\n\n") // paragraph separator = blank line between paragraphs
    .replace(/\r\n?|[\u2028\u0085\u000B\u000C]/g, "\n")
    .replace(/[\u00A0\u2007\u202F]/g, " "); // non-breaking spaces -> normal spaces
  let lines = raw.split("\n");

  // Strip a trailing signature block, e.g. "JESS B MENDEZ" / "Police Brigadier General",
  // so it doesn't end up inside HOW / ACTION TAKEN. It is kept in "Other information".
  let signature = "";
  {
    let end = lines.length;
    while (end > 0 && !cleanLine(lines[end - 1])) end--;
    let start = end;
    while (start > 0 && cleanLine(lines[start - 1])) start--;
    const block = lines.slice(start, end).map(cleanLine);
    const RANK_RE = /\b(police|pnp|brigadier|general|colonel|lieutenant|major|captain|commander|director|chief|superintendent|inspector|sergeant|corporal|patrolman|patrolwoman|p?bgen|p?col|p?ltcol|p?maj|p?cpt|p?lt|pssg|pmsg|psmsg|pcpl|pat|sgd\.?|signed|officer[-\s]in[-\s]charge|oic|acting|chief\s+of\s+police|cop)\b/i;
    const looksLikeSignature =
      start > 0 &&
      block.length >= 1 && block.length <= 3 &&
      block.every((l) => l.length <= 60 && !matchLabel(l) && !/[.!?]$/.test(l.replace(/\b[A-Z]\.$/, ""))) &&
      // first line is a NAME in capitals, e.g. "JESS B MENDEZ" or "PCOL JUAN A. DELA CRUZ"
      /^[A-ZÑ][A-ZÑ.'\-]*(\s+[A-ZÑ][A-ZÑ.'\-]*){1,4}$/.test(block[0]) &&
      block.some((l) => RANK_RE.test(l));
    if (looksLikeSignature) {
      signature = block.join(", ");
      lines = lines.slice(0, start);
    }
  }
  const sections = {};
  const order = [];
  let current = null;
  const preamble = [];

  for (const line of lines) {
    const cleaned = cleanLine(line);
    const label = cleaned ? matchLabel(cleaned) : null;
    if (label) {
      current = label.key;
      if (!sections[current]) { sections[current] = []; order.push(current); }
      if (label.value) sections[current].push(label.value);
    } else if (current) {
      // Keep blank lines as paragraph breaks (only once the section has content)
      if (cleaned) sections[current].push(cleaned);
      else if (sections[current].length && sections[current][sections[current].length - 1] !== "") sections[current].push("");
    } else if (cleaned) {
      preamble.push(cleaned);
    }
  }

  // Multi-paragraph text: paragraphs separated by a blank line, as pasted
  const get = (key) => (sections[key] || []).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  // One-line text (When / Where / Why): join paragraphs with a space
  const getLine = (key) => get(key).replace(/\s*\n+\s*/g, " ").trim();
  const fields = {};
  const unlabeled = order.length === 0;

  if (unlabeled) {
    // No labels: treat the whole message as the description
    const all = preamble.join("\n").trim();
    if (all) fields.description = all;
  } else {
    if (get("what")) fields.description = get("what");
    else if (preamble.length) fields.description = preamble.join("\n");
    if (getLine("when")) fields.date = getLine("when");
    if (getLine("where")) fields.location = getLine("where");
    if (get("who")) fields.officer = get("who");
    if (getLine("why")) fields.why = getLine("why");
    // HOW and ACTION TAKEN go to their own fields, exactly as pasted
    if (get("how")) fields.how = get("how");
    if (get("action")) fields.actionDescription = get("action");

    // No "ACTION TAKEN:" section? Many reports end HOW with what was done, e.g.
    // "The accused are presently under the custody of Balanga CPS for documentation and
    // proper disposition." Move that final paragraph to Action taken so the field isn't empty.
    if (!fields.actionDescription && fields.how) {
      const paragraphs = fields.how.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const last = paragraphs[paragraphs.length - 1];
      const ACTION_RE = /\b(custody|turned\s+over|brought\s+to|detained|filed|filing|referred|endorsed|inquest|disposition|documentation|released|confiscated|seized|impounded|issued\s+(a\s+)?(citation|ticket|warning)|cited|apprehended)\b/i;
      if (paragraphs.length >= 2 && ACTION_RE.test(last)) {
        fields.actionDescription = last;
        fields.how = paragraphs.slice(0, -1).join("\n\n");
      }
    }
    if (getLine("assigned")) fields.assignedOfficer = getLine("assigned");
    if (get("other")) fields.followUpNotes = get("other");
    if (signature) {
      fields.followUpNotes = [fields.followUpNotes, `Reported by: ${signature}`].filter(Boolean).join("\n\n");
    }
    if (getLine("link")) fields.link = getLine("link");
  }

  // Department / incident type: explicit label first, then classify the WHAT text
  const deptText = getLine("department");
  const explicitType =
    matchOption(deptText, incidentTypes) ||
    detectIncidentType(fields.description, raw, incidentTypes);
  if (explicitType) fields.incidentType = explicitType;

  // Action type: a short value like "Arrest" can match an option name directly;
  // longer sentences are classified by keywords — ACTION TAKEN first, then HOW
  const actionLabel = getLine("action");
  const actionType =
    (actionLabel && actionLabel.length <= 40 ? matchOption(actionLabel, actionTypes) : "") ||
    detectActionType(fields.actionDescription) ||
    detectActionType(fields.how);
  if (actionType && (!actionTypes.length || actionTypes.includes(actionType))) fields.actionType = actionType;

  // Action date from WHEN
  const iso = toIsoDate(fields.date);
  if (iso) fields.actionDate = iso;

  // Municipality / district: explicit label, then WHERE, then anywhere in the text
  const muni =
    detectMunicipality(get("municipality")) ||
    detectMunicipality(fields.location) ||
    detectMunicipality(raw);
  if (muni) {
    fields.municipality = muni.municipality;
    fields.district = muni.district;
  }

  return { fields, detected: Object.keys(fields), unlabeled };
}
