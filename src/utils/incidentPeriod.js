// Shared rules for which month/year and municipality an incident belongs to.
// The Incidents page files each report under the `month` / `year` fields it saves
// (parsed from the free-text "When"), so reports built from incidents must use the
// same fields; parsing `date` with new Date() alone drops entries such as
// "December 3, 2026 at 0800H" that JavaScript cannot read.

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_ABBR = MONTH_NAMES.map((m) => m.slice(0, 3).toLowerCase());

export const BATAAN_MUNICIPALITIES = [
  'Limay', 'Abucay', 'Morong', 'Pilar', 'Bagac', 'Orani', 'Samal', 'Hermosa',
  'Balanga City', 'Orion', 'Dinalupihan', 'Mariveles',
];

const monthIndexFromText = (text) => {
  if (!text) return -1;
  const s = String(text).trim();
  const lower = s.toLowerCase();
  const full = MONTH_NAMES.findIndex((m) => lower.includes(m.toLowerCase()));
  if (full !== -1) return full;
  const abbr = MONTH_ABBR.findIndex((m) => new RegExp(`\\b${m}`).test(lower));
  if (abbr !== -1) return abbr;
  const iso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    const i = parseInt(iso[2], 10) - 1;
    if (i >= 0 && i < 12) return i;
  }
  const mdy = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mdy) {
    const i = parseInt(mdy[1], 10) - 1;
    if (i >= 0 && i < 12) return i;
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? -1 : d.getMonth();
};

const yearFromText = (text) => {
  if (!text) return null;
  const s = String(text);
  const m = s.match(/\b(19\d{2}|20\d{2})\b/);
  if (m) return parseInt(m[1], 10);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.getFullYear();
};

// 0-11, or -1 when unknown. Prefers the saved `month` field, like the Incidents page.
export const getIncidentMonthIndex = (incident) => {
  if (!incident) return -1;
  if (incident.month) {
    const i = MONTH_NAMES.findIndex((m) => m.toLowerCase() === String(incident.month).trim().toLowerCase());
    if (i !== -1) return i;
  }
  return monthIndexFromText(incident.date);
};

// Full year as a number, or null when unknown. Prefers the saved `year` field.
export const getIncidentYear = (incident) => {
  if (!incident) return null;
  if (incident.year != null && String(incident.year).trim() !== '') {
    const y = parseInt(incident.year, 10);
    if (!isNaN(y)) return y;
  }
  return yearFromText(incident.date);
};

// Entries the Incidents page hides (no real description) are left out of reports too.
export const hasValidDescription = (incident) =>
  !!incident?.description &&
  String(incident.description).trim() !== '' &&
  incident.description !== 'No description available';

// Map a stored municipality ("balanga", "BALANGA CITY ", "Mariveles, Bataan") to the
// canonical name; falls back to the location text; null when none can be found.
export const getIncidentMunicipality = (incident) => {
  const match = (text) => {
    if (!text) return null;
    const lower = String(text).toLowerCase();
    if (lower.includes('balanga')) return 'Balanga City';
    return BATAAN_MUNICIPALITIES.find((m) => lower.includes(m.toLowerCase())) || null;
  };
  return match(incident?.municipality) || match(incident?.location) || null;
};
