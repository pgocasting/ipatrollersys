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
  ["other", ["other information", "other informations", "other relevant information", "other info", "other details", "other matters", "others", "additional information", "additional info", "remarks", "remark", "notes", "note", "iba pang impormasyon"]],
  ["assigned", ["assigned officer", "assigned officers", "officer assigned", "assigned personnel", "assigned investigator", "assigned to", "investigator on case", "investigator-on-case", "investigator on the case", "case investigator", "investigator", "ioc", "officer in charge", "officer-in-charge", "oic", "handling officer", "responding officer", "responding officers", "responding unit", "responding units"]],
  ["action", ["actions taken", "action taken", "action/s taken", "actions undertaken", "action undertaken", "action done", "actions", "action", "aksyon", "aksiyon", "ginawang aksyon", "disposition"]],
  ["department", ["department", "dept", "office", "agency", "incident type", "type of incident", "nature of incident", "nature of case", "nature", "category", "type", "offense", "offence", "crime"]],
  ["when", ["date and time of incident", "date & time of incident", "date and time of occurrence", "date and time", "date & time", "date/time", "time and date", "date of incident", "time of incident", "date of occurrence", "dtg", "when", "date", "time", "kailan", "petsa"]],
  ["where", ["place of incident", "place of occurrence", "location of incident", "scene of incident", "where", "location", "place", "address", "area", "venue", "saan", "lugar"]],
  ["who", ["persons involved", "person involved", "personnel involved", "involved persons", "involved", "who", "personnel", "officer", "officers", "reported by", "sino", "victims", "victim", "victim/s", "suspects", "suspect", "suspect/s", "accused", "complainants", "complainant", "complainant/s", "subject person", "witness", "witnesses"]],
  ["why", ["why", "reason", "cause", "motive", "violation", "bakit", "dahilan"]],
  ["how", ["how", "method", "narrative", "narration", "facts of the case", "paano", "salaysay"]],
  ["what", ["what", "incident", "description", "details", "subject", "report", "ano", "pangyayari"]],
  ["municipality", ["municipality", "town", "city", "bayan"]],
  ["district", ["district"]],
  ["link", ["link", "url", "facebook link", "fb link", "post link"]],
];

// Sub-labels merged into a bigger field keep their name in front of the value, so
// "VICTIM: Juan" and "SUSPECT: Pedro" can still be told apart inside "Who".
const KEEP_LABEL = new Set([
  "victims", "victim", "victim/s", "suspects", "suspect", "suspect/s", "accused",
  "complainants", "complainant", "complainant/s", "subject person", "witness", "witnesses",
  "reported by", "responding unit", "responding units",
]);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One regex that recognises "<label><sep><rest>" at the start of a (cleaned) line.
const LABEL_LOOKUP = [];
LABELS.forEach(([key, words]) => words.forEach((w) => LABEL_LOOKUP.push([w, key])));
LABEL_LOOKUP.sort((a, b) => b[0].length - a[0].length);
const LABEL_RE = new RegExp(
  `^(${LABEL_LOOKUP.map(([w]) => escapeRe(w).replace(/\s+/g, "\\s*")).join("|")})\\s*(?:[:：=\\-–—]+|$)\\s*(.*)$`,
  "i"
);

/**
 * When the message arrives without line breaks ("FOR: CPNP FROM: RD WHAT: … WHEN: …"),
 * put every main CAPITAL label back on its own line. Only runs when no line already starts
 * with a main label, so normal multi-line reports are not touched.
 */
const MAIN_KEYS = new Set(["what", "when", "where", "who", "why", "how", "action", "other"]);
function splitInlineLabels(text) {
  const hasLineLabel = text.split("\n").some((l) => {
    const c = cleanLine(l);
    const m = c ? matchLabel(c) : null;
    return m && MAIN_KEYS.has(m.key) && m.key !== "other";
  });
  if (hasLineLabel) return text;
  return text.replace(
    /[ \t]*\*?\b(OTHER INFORMATIONS?|ACTIONS? TAKEN|WHAT|WHEN|WHERE|WHO|WHY|HOW)\*?[ \t]*[:：]/g,
    "\n$1:"
  );
}

/** Remove Viber/WhatsApp formatting, emoji and bullets from the start of a line. */
function cleanLine(line) {
  return String(line)
    .normalize("NFKC")                                 // full-width letters / colons -> normal
    .replace(/[\p{Cf}\p{Variation_Selector}]/gu, "")   // invisible chars (zero-width, direction marks…)
    .replace(/[*_~`]/g, "")                             // bold/italic/strike markers
    .replace(/^[\s\p{Extended_Pictographic}☀-➿•▪▫◦●○■□►▶➤→\-–—>]+/u, "") // emoji, bullets
    .replace(/^\d{1,2}[.)]\s+/, "")                     // "1. " numbering
    .trim();
}

/** A content line as written: only Viber formatting markers and invisible chars removed. */
function contentLine(line) {
  return String(line)
    .replace(/[\p{Cf}\p{Variation_Selector}]/gu, "")
    .replace(/[*~`]/g, "")
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, "$1$2") // _italic_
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
  return { key: entry[1], value: rest.trim(), label: entry[0] };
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
    // Citation first: "The apprehended individuals were issued citation tickets" is a citation
    [/\b(citations?|tickets?|ticketed|tov|traffic\s+violation\s+receipt|ovr)\b/, "Citation Issued"],
    [/\b(arrest(ed|ing)?|apprehend(ed|ing)?|nahuli|hinuli|inaresto)\b/, "Arrest Made"],
    [/\b(case\s+(was\s+)?filed|filed\s+(a\s+)?case|filing\s+of|complaint\s+filed|inquest)\b/, "Case Filed"],
    [/\bprosecutors?\b/, "Referred to Prosecutor"],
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
      // Warrant service / manhunt operations have no own department → "Other (…)".
      // "OPLAN GALUGAD" alone is just the patrol name: the violation decides (e.g. gambling).
      [/\b(wanted\s+persons?|most\s+wanted|warrants?\s+of\s+arrest|service\s+of\s+(a\s+)?warrant|manhunt)\b/, "Other"],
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
  const dateOnly = DATE_RES.map((re) => (whenText.match(re) || [])[0]).find(Boolean) || "";
  const candidates = [
    dateOnly.replace(/(\d)(st|nd|rd|th)\b/gi, "$1").replace(/\b(day\s+)?of\s+/i, ""),
    cleaned,
    cleaned.split(/[,@]| at /i).slice(0, 2).join(" "),
  ].filter(Boolean);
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

// A paragraph that describes what was done (custody, filing, turnover …)
const ACTION_RE = /\b(custody|turned\s+over|brought\s+to|detained|filed|filing|referred|endorsed|inquest|disposition|documentation|released|confiscated|seized|impounded|issued\s+(a\s+)?(citation|ticket|warning)|cited|apprehended)\b/i;

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE_RES = [
  new RegExp(`\\b${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?\\s*,?\\s*\\d{4}\\b`, "i"),          // December 1, 2026
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:(?:day\\s+)?of\\s+)?${MONTH}\\s*,?\\s*\\d{4}\\b`, "i"), // 1 December 2026 / 1st of Dec 2026
  /\b\d{4}-\d{1,2}-\d{1,2}\b/,                                                            // 2026-12-01
  /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/,                                                  // 12/01/2026
];
const TIME_RE = /\b(?:\d{1,2}:\d{2}\s*(?:[ap]\.?\s?m\.?|h(?:rs?)?\b|hours\b)?|\d{1,2}\s*[ap]\.?\s?m\.?|\d{4}\s*(?:h|hrs?|hours|h\.)(?=\W|$))/i;

/** Find "December 1, 2026 2:30 PM" style date (and time, if near it) in free text. */
export function extractWhenText(text) {
  if (!text) return "";
  const t = String(text);
  for (const re of DATE_RES) {
    const m = t.match(re);
    if (!m) continue;
    const date = m[0].trim();
    // look for a time just before or after the date
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 40);
    const before = t.slice(Math.max(0, m.index - 40), m.index);
    const timeAfter = after.match(TIME_RE);
    const timeBefore = before.match(new RegExp(TIME_RE.source + "(?![\\s\\S]*" + TIME_RE.source + ")", "i"));
    const time = (timeAfter && timeAfter[0]) || (timeBefore && timeBefore[0]) || "";
    return time ? `${date}, ${time.trim()}` : date;
  }
  return "";
}

/** Find a barangay / sitio location such as "Brgy. Tuyo, Balanga City, Bataan" in free text. */
export function extractLocationText(text) {
  if (!text) return "";
  const m = String(text).match(/\b(?:brgy\.?|bgy\.?|barangay|sitio|purok)\s+[^\n;]{2,140}/i);
  if (!m) return "";
  let loc = m[0]
    // stop where the sentence continues with something that isn't the place
    .split(/\s+(?:where(?:in)?|when|while|wherein|at\s+(?:around|about)|on\s+or\s+about|on\s+(?:the\s+)?\d|and\s+(?:was|were|the)|who|which|that|by|for|after|during|to\s+serve)\b/i)[0]
    .replace(/(,?\s*bataan)\b.*$/i, "$1")
    .replace(/[.,;:\s]+$/, "")
    .trim();
  // stop at the end of a sentence (". " followed by a capital), keeping "Brgy." abbreviations
  const sentenceEnd = loc.search(/(?<!\b(?:brgy|bgy|st|sto|sta|no|blk|lot|ph|mt))\.\s+[A-Z]/i);
  if (sentenceEnd > 0) loc = loc.slice(0, sentenceEnd).trim();
  return loc.length >= 4 ? loc : "";
}

/** Find people named in the narrative, e.g. "… identified as Juan Dela Cruz, 35 years old …". */
export function extractWhoText(text) {
  if (!text) return "";
  const names = [];
  const re = /\b(?:identified\s+as|named|alias|a\.k\.a\.?)[ \t]+([A-ZÑ][A-Za-zÑñ'-]*\.?(?:[ \t]+(?:[A-ZÑ][A-Za-zÑñ'-]*\.?|y|de|dela|del|delos|de[ \t]+la)){0,5})/g;
  let m;
  while ((m = re.exec(String(text))) && names.length < 5) {
    const name = m[1].replace(/[.,]+$/, "").trim();
    if (name.split(/\s+/).length >= 2 && !names.includes(name)) names.push(name);
  }
  return names.join("\n");
}

/**
 * True when the text is a whole report (at least two of WHAT / WHEN / WHERE / WHO / WHY /
 * HOW / ACTION TAKEN labels), not just a value for one field. Used to split a report that
 * was pasted straight into a form field (e.g. into "What") instead of the paste box.
 */
export function looksLikeReport(text) {
  const MAIN = new Set(["what", "when", "where", "who", "why", "how", "action"]);
  const found = new Set();
  // Viber line / paragraph separators (U+2028, U+2029, U+0085) count as line breaks
  const BREAKS = [0x2028, 0x2029, 0x85, 0x0b, 0x0c].map((c) => String.fromCharCode(c));
  let normalized = String(text || "").replace(/\r\n?/g, "\n");
  BREAKS.forEach((b) => { normalized = normalized.split(b).join("\n"); });
  splitInlineLabels(normalized.replace(/\p{Cf}/gu, ""))
    .split("\n")
    .forEach((line) => {
      const c = cleanLine(line);
      const l = c ? matchLabel(c) : null;
      if (l && MAIN.has(l.key)) found.add(l.key);
    });
  return found.size >= 2;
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
    .replace(/[\u00A0\u2007\u202F]/g, " ") // non-breaking spaces -> normal spaces
    // Invisible formatting characters Viber adds around lines (direction marks, isolates,
    // word joiners, zero-width spaces\u2026). Left in, "WHAT:" is not seen as a label and the
    // whole message ends up in "What".
    .replace(/\p{Cf}/gu, "");
  let lines = splitInlineLabels(raw).split("\n");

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
      if (KEEP_LABEL.has(label.label)) {
        const name = label.label.replace(/\b\w/g, (c) => c.toUpperCase());
        sections[current].push(label.value ? `${name}: ${label.value}` : `${name}:`);
      } else if (label.value) {
        sections[current].push(label.value);
      }
    } else if (current) {
      // Keep the line exactly as written (numbering "1." / "A." and bullets stay);
      // only Viber bold/italic markers are removed. Blank lines stay as paragraph breaks.
      if (cleaned) sections[current].push(contentLine(line));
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

  // Paragraphs of the text before the first label (or of the whole message when unlabeled)
  const preambleText = preamble.join("\n").replace(/\n{3,}/g, "\n\n").trim();

  if (unlabeled) {
    // No labels: first paragraph is the incident (What), the rest is the narrative (How)
    const paragraphs = lines
      .map(cleanLine)
      .join("\n")
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (paragraphs.length >= 2) {
      fields.description = paragraphs[0];
      let rest = paragraphs.slice(1);
      // last paragraph about custody / filing / turnover → Action taken
      if (ACTION_RE.test(rest[rest.length - 1])) {
        fields.actionDescription = rest[rest.length - 1];
        rest = rest.slice(0, -1);
      }
      if (rest.length) fields.how = rest.join("\n\n");
    } else if (paragraphs.length === 1) {
      fields.description = paragraphs[0];
    }
  } else {
    // WHAT is one statement: lines wrapped by Viber ("…JBM Patrol\nSystem, …") are joined
    if (get("what")) fields.description = get("what").replace(/([^\n])\n(?!\n)/g, "$1 ").replace(/[ \t]{2,}/g, " ");
    else if (preambleText) fields.description = preambleText;
    if (getLine("when")) fields.date = getLine("when");
    if (getLine("where")) fields.location = getLine("where");
    if (get("who")) fields.officer = get("who");
    if (getLine("why")) fields.why = getLine("why");
    // HOW and ACTION TAKEN go to their own fields, exactly as pasted
    if (get("how")) fields.how = get("how");
    if (get("action")) fields.actionDescription = get("action");
    if (getLine("assigned")) fields.assignedOfficer = getLine("assigned");
    if (get("other")) fields.followUpNotes = get("other");
    if (getLine("link")) fields.link = getLine("link");
    // No WHAT but a HOW: use its first sentence as the incident description
    if (!fields.description && fields.how) {
      const first = fields.how.split(/\n\s*\n/)[0].match(/^.+?[.!?](\s|$)/s);
      fields.description = (first ? first[0] : fields.how.split(/\n\s*\n/)[0]).trim();
    }
  }

  // Labeled reports are kept exactly per section: HOW keeps all its paragraphs and
  // Action taken only holds what is under "ACTION TAKEN:" (nothing is moved between fields).

  if (signature) {
    fields.followUpNotes = [fields.followUpNotes, `Reported by: ${signature}`].filter(Boolean).join("\n\n");
  }

  // ── Fill what is still missing from anywhere in the message ──
  const bodyText = [fields.description, fields.how, fields.actionDescription, preambleText, raw].filter(Boolean).join("\n");
  // WHEN: missing → look for a date (and time) in the text; very long → keep only the date/time
  if (!fields.date) {
    const found = extractWhenText(bodyText);
    if (found) fields.date = found;
  } else if (fields.date.length > 80) {
    fields.date = extractWhenText(fields.date) || fields.date.slice(0, 100).trim();
  }
  // WHERE: missing → look for "Brgy. …" / "Barangay …" / "Sitio …"
  if (!fields.location) {
    const found = extractLocationText(bodyText);
    if (found) fields.location = found;
  }
  // WHO: missing → names in "Who"-style sub-labels were already caught; try "suspect/victim identified as …"
  if (!fields.officer) {
    const found = extractWhoText(bodyText);
    if (found) fields.officer = found;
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
    detectActionType(fields.how) ||
    detectActionType(fields.description);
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
