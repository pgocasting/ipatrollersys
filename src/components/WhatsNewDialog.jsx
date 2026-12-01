import React from "react";
import { Sparkles, Wrench, ArrowUpRight, CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import { CHANGELOG, APP_VERSION, formatReleaseDate } from "../data/changelog";

const CHANGE_TYPES = {
  new:      { label: "New",      icon: Sparkles,   className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  improved: { label: "Improved", icon: ArrowUpRight, className: "bg-blue-50 text-blue-700 border-blue-200" },
  fixed:    { label: "Fixed",    icon: Wrench,     className: "bg-amber-50 text-amber-700 border-amber-200" },
};

export default function WhatsNewDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl lg:max-w-2xl">
        <DialogHeader className="border-b p-6 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
              <Sparkles className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-xl">What's new</DialogTitle>
              <DialogDescription>
                You're on <span className="font-semibold text-slate-700">version {APP_VERSION}</span>. Latest updates are listed first.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <ol className="relative space-y-8 border-l border-slate-200 pl-6">
            {CHANGELOG.map((release, index) => {
              const isLatest = index === 0;
              return (
                <li key={release.version} className="relative">
                  {/* Timeline dot */}
                  <span
                    className={cn(
                      "absolute -left-[31px] top-1 flex size-4 items-center justify-center rounded-full border-2 border-white",
                      isLatest ? "bg-primary ring-4 ring-blue-100" : "bg-slate-300"
                    )}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={cn("font-bold tabular-nums", !isLatest && "bg-slate-800")}>v{release.version}</Badge>
                    {isLatest && (
                      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">Latest</Badge>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" />
                      {formatReleaseDate(release.date, { month: "long", day: "numeric", year: "numeric" })}
                    </span>
                  </div>

                  <h3 className="mt-2 font-semibold text-slate-900">{release.title}</h3>

                  <ul className="mt-3 space-y-2">
                    {release.changes.map((change, cIdx) => {
                      const meta = CHANGE_TYPES[change.type] || CHANGE_TYPES.improved;
                      const Icon = meta.icon;
                      return (
                        <li key={cIdx} className="flex items-start gap-2.5 text-sm">
                          <Badge variant="outline" className={cn("mt-px w-[96px] shrink-0 justify-start gap-1", meta.className)}>
                            <Icon className="size-3 shrink-0" />
                            {meta.label}
                          </Badge>
                          <span className="leading-relaxed text-slate-700">{change.text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>
        </div>
      </DialogContent>
    </Dialog>
  );
}
