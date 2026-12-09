// Pages a non-admin user can VIEW on top of their access level ("Extra page access"
// in Users → Add / Edit user). Stored on the user as `extraPages: string[]` (page ids).
// They are view-only there: see isViewOnlyPage in AuthContext.
export const EXTRA_PAGE_OPTIONS = [
  { value: "ipatroller", label: "I-Patroller" },
  { value: "commandcenter", label: "Command Center" },
  { value: "incidents", label: "Incidents" },
  { value: "reports", label: "Reports" },
];

// Pages each access level already opens (keep in step with the menu in Layout.jsx)
const LEVEL_PAGES = {
  ipatroller: ["ipatroller", "commandcenter", "reports", "users"],
  "command-center": ["commandcenter"],
  incidents: ["incidents"],
};

// Extra pages that make sense for an access level (the ones it doesn't have yet).
// Viewing users are limited to their one allowed page, so they get none.
export function getExtraPageOptions(accessLevel) {
  if (!accessLevel || accessLevel === "viewing") return [];
  const own = LEVEL_PAGES[accessLevel] || [];
  return EXTRA_PAGE_OPTIONS.filter((opt) => !own.includes(opt.value));
}

// Clean a stored value: only known page ids, no duplicates
export function normalizeExtraPages(pages) {
  if (!Array.isArray(pages)) return [];
  const allowed = new Set(EXTRA_PAGE_OPTIONS.map((opt) => opt.value));
  return [...new Set(pages.filter((p) => allowed.has(p)))];
}

// Extra pages kept when saving a user with this access level
export function extraPagesForLevel(pages, accessLevel) {
  const options = new Set(getExtraPageOptions(accessLevel).map((opt) => opt.value));
  return normalizeExtraPages(pages).filter((p) => options.has(p));
}
