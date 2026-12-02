import React from "react";
import { Sparkles, Wrench, ArrowUpRight, CalendarDays, ChevronDown, History } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import { APP_VERSION, formatReleaseDate, releasesForPage, changePages, PAGE_LABELS } from "../data/changelog";

// Change groups, in the order they are shown
const GROUPS = [
  {
    type: "new",
    title: "New features",
    hint: "Things you can do now",
    icon: Sparkles,
    tone: { icon: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500", chip: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  },
  {
    type: "improved",
    title: "Improvements",
    hint: "Works better or is easier to use",
    icon: ArrowUpRight,
    tone: { icon: "bg-blue-100 text-blue-700", dot: "bg-blue-500", chip: "border-blue-200 bg-blue-50 text-blue-700" },
  },
  {
    type: "fixed",
    title: "Fixes",
    hint: "Problems that were solved",
    icon: Wrench,
    tone: { icon: "bg-amber-100 text-amber-700", dot: "bg-amber-500", chip: "border-amber-200 bg-amber-50 text-amber-700" },
  },
];

// "Incidents: Department is now…" → { area: "Incidents", text: "Department is now…" }
function splitArea(text) {
  // Page names are 1–2 words ("Incidents", "Command Center"); longer prefixes are sentences
  const m = String(text).match(/^([A-Z][A-Za-z&/]+(?: [A-Z][A-Za-z&/]+)?):\s+(.*)$/s);
  if (!m) return { area: "", text };
  const rest = m[2];
  return { area: m[1].trim(), text: rest.charAt(0).toUpperCase() + rest.slice(1) };
}

// showPages: label each change with the page(s) it belongs to (used in "All updates");
// on a single page the label is left out because every change is for that page.
function groupChanges(release, showPages) {
  return GROUPS.map((g) => ({
    ...g,
    items: release.changes
      .filter((c) => (c.type || "improved") === g.type)
      .map((c) => {
        const { text } = splitArea(c.text);
        const area = showPages
          ? changePages(c, release).map((pg) => PAGE_LABELS[pg] || pg).join(" · ")
          : "";
        return { area, text };
      }),
  })).filter((g) => g.items.length);
}

function ChangeGroups({ release, showPages = false, compact = false }) {
  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {groupChanges(release, showPages).map((group) => {
        const Icon = group.icon;
        return (
          <section key={group.type}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className={cn("flex size-6 items-center justify-center rounded-md", group.tone.icon)}>
                <Icon className="size-3.5" />
              </span>
              <h4 className="text-sm font-semibold text-slate-900">{group.title}</h4>
              {!compact && <span className="text-xs text-muted-foreground">· {group.hint}</span>}
            </div>
            <ul className="mt-2 space-y-1.5 pl-6 sm:pl-8">
              {group.items.map((item, i) => (
                <li key={i} className="relative text-sm leading-relaxed text-slate-700">
                  <span className={cn("absolute -left-4 top-[9px] size-1.5 rounded-full", group.tone.dot)} />
                  {item.area && (
                    <span className="mr-1.5 inline-flex rounded border border-slate-200 bg-slate-50 px-1.5 py-px align-[1px] text-[11px] font-medium text-slate-600">
                      {item.area}
                    </span>
                  )}
                  {item.text}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CountChips({ changes }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {GROUPS.map((g) => {
        const n = changes.filter((c) => (c.type || "improved") === g.type).length;
        if (!n) return null;
        return (
          <span key={g.type} className={cn("rounded-full border px-1.5 py-px text-[11px] font-medium tabular-nums", g.tone.chip)}>
            {n} {g.type === "new" ? "new" : g.type === "fixed" ? (n === 1 ? "fix" : "fixes") : "improved"}
          </span>
        );
      })}
    </div>
  );
}

/**
 * page:       the page the user is on (sidebar id, e.g. "commandcenter") — only its updates are shown
 * canViewAll: admins can switch to "All updates"
 */
export default function WhatsNewDialog({ open, onOpenChange, page, canViewAll = false }) {
  const pageLabel = PAGE_LABELS[page] || "";
  const [scope, setScope] = React.useState(page ? "page" : "all");
  const showAll = scope === "all" || !page;
  const releases = releasesForPage(showAll ? "all" : page);
  const [latest, ...older] = releases;
  const [expanded, setExpanded] = React.useState(() => new Set());

  // Each time the dialog opens: back to this page's updates, older updates collapsed
  React.useEffect(() => {
    if (open) {
      setExpanded(new Set());
      setScope(page ? "page" : "all");
    }
  }, [open, page]);

  const toggle = (version) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(version) ? next.delete(version) : next.add(version);
      return next;
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl lg:max-w-2xl">
        <DialogHeader className="border-b p-4 pr-12 text-left sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 sm:size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
              <Sparkles className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg sm:text-xl">
                What's new{!showAll && pageLabel ? <span className="text-slate-500"> · {pageLabel}</span> : null}
              </DialogTitle>
              <DialogDescription>
                {!showAll && pageLabel
                  ? <>Updates made to <span className="font-semibold text-slate-700">{pageLabel}</span> only. System version {APP_VERSION}.</>
                  : <>All updates to the system. You're on <span className="font-semibold text-slate-700">version {APP_VERSION}</span>.</>}
              </DialogDescription>
            </div>
          </div>
          {canViewAll && page && (
            <div className="mt-3 flex w-full rounded-lg border bg-slate-50 p-0.5 text-xs font-medium sm:inline-flex sm:w-fit" role="tablist" aria-label="Which updates to show">
              {[["page", pageLabel || "This page"], ["all", "All updates"]].map(([key, text]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={scope === key}
                  onClick={() => { setScope(key); setExpanded(new Set()); }}
                  className={cn(
                    "min-h-9 flex-1 truncate rounded-md px-3 py-1 transition-colors sm:min-h-0 sm:flex-none",
                    scope === key ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 p-3 sm:space-y-6 sm:p-6">
          {!latest && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-white px-6 py-12 text-center">
              <Sparkles className="mb-2 size-6 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">No updates for {pageLabel || "this page"} yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Changes to this page will show up here.</p>
            </div>
          )}
          {/* Latest update */}
          {latest && (
            <section className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
              <div className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white px-4 py-3 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="font-bold tabular-nums">v{latest.version}</Badge>
                  <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Latest update</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {formatReleaseDate(latest.date, { month: "long", day: "numeric", year: "numeric" })}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-slate-900 sm:text-lg">{latest.title}</h3>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <ChangeGroups release={latest} showPages={showAll} />
              </div>
            </section>
          )}

          {/* Earlier updates */}
          {older.length > 0 && (
            <section>
              <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 px-1">
                <History className="size-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-700">Earlier updates</h3>
                <span className="text-xs text-muted-foreground">· click one to see the details</span>
              </div>
              <ul className="divide-y overflow-hidden rounded-xl border bg-white">
                {older.map((release) => {
                  const isOpen = expanded.has(release.version);
                  return (
                    <li key={release.version}>
                      <button
                        type="button"
                        onClick={() => toggle(release.version)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-2.5 px-3 py-3 text-left transition-colors hover:bg-slate-50 sm:gap-3 sm:px-4"
                      >
                        <Badge variant="outline" className="w-14 shrink-0 justify-center bg-slate-50 sm:w-16 font-semibold tabular-nums text-slate-700">
                          v{release.version}
                        </Badge>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-medium text-slate-900 sm:line-clamp-none sm:truncate">{release.title}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-xs text-muted-foreground">
                              {formatReleaseDate(release.date)}
                            </span>
                            <CountChips changes={release.changes} />
                          </div>
                        </div>
                        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform", isOpen && "rotate-180")} />
                      </button>
                      {isOpen && (
                        <div className="border-t bg-slate-50/50 px-3 py-3 sm:px-4 sm:pl-[92px]">
                          <ChangeGroups release={release} showPages={showAll} compact />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
