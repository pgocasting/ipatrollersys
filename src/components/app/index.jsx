// Reusable page building blocks built on shadcn/ui + lucide-react.
// Every page uses these so the whole system looks consistent.
import React from "react";
import { Search, X, ArrowRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { tone } from "./tones";

export { default as DraggableFab } from "./DraggableFab";

/* ── Page header: title, description, actions, optional bottom slot (tabs) ──
   mobileTabsBelow: on phones the bottom slot is shown under the header instead
   of inside it. The slot is rendered twice, so only use it for controlled tabs. */
export function PageHeader({ icon: Icon, eyebrow, title, description, actions, children, className, mobileTabsBelow = false }) {
  return (
    <>
    <header data-slot="page-header" className={cn("sticky top-0 z-30 border-b bg-white/85 backdrop-blur-md supports-[backdrop-filter]:bg-white/70", className)}>
      <div className="px-4 sm:px-6 lg:px-8 pt-3 pb-3 sm:pt-5 sm:pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            {Icon && (
              <div className="hidden sm:flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
                <Icon className="size-5" />
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && <div className="mb-1 flex flex-wrap items-center gap-2">{eyebrow}</div>}
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:font-bold">{title}</h1>
              {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children && <div className={cn("mt-3 sm:mt-4", mobileTabsBelow && "max-md:hidden")}>{children}</div>}
      </div>
    </header>
    {children && mobileTabsBelow && (
      <div data-slot="page-subnav" className="shrink-0 px-4 pt-3 md:hidden">{children}</div>
    )}
    </>
  );
}

/* ── Page body wrapper with consistent padding ── */
export function PageBody({ className, children }) {
  return <div className={cn("flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6", className)}>{children}</div>;
}

/* ── KPI / stat card ── */
export function StatCard({ label, value, suffix, hint, icon: Icon, tone: toneName = "blue", onClick, footer, className }) {
  const t = tone(toneName);
  const clickable = typeof onClick === "function";
  return (
    <Card
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => (e.key === "Enter" || e.key === " ") && onClick() : undefined}
      className={cn(
        "gap-0 py-0 group",
        clickable && "cursor-pointer hover:shadow-elevated hover:border-slate-300 focus-visible:ring-4 focus-visible:ring-ring/20",
        className
      )}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
              {value}
              {suffix && <span className="ml-0.5 text-base font-medium text-slate-400">{suffix}</span>}
            </p>
            {hint && <p className={cn("mt-1 text-xs font-medium", t.text)}>{hint}</p>}
          </div>
          {Icon && (
            <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform group-hover:scale-105", t.icon)}>
              <Icon className="size-5" />
            </div>
          )}
        </div>
        {(footer || clickable) && (
          <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
            <div className="flex min-w-0 flex-wrap items-center gap-3">{footer}</div>
            {clickable && <ArrowRight className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ── Small colored dot with label (legend / status) ── */
export function Dot({ tone: toneName = "slate", children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn("size-2 rounded-full", tone(toneName).bar)} />
      {children}
    </span>
  );
}

/* ── Tinted badge using the shared tones ── */
export function ToneBadge({ tone: toneName = "slate", icon: Icon, className, children }) {
  return (
    <Badge variant="outline" className={cn("gap-1 font-semibold", tone(toneName).soft, className)}>
      {Icon && <Icon className="size-3" />}
      {children}
    </Badge>
  );
}

/* ── Search box with clear button ── */
export function SearchInput({ value, onChange, placeholder = "Search…", className }) {
  return (
    <div className={cn("relative w-full", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 pl-9 pr-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 sm:right-2 sm:size-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/* ── Segmented filter chips ── */
export function FilterChips({ options, value, onChange, className }) {
  return (
    <div className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1", className)}>
      {options.map((opt) => {
        const o = typeof opt === "string" ? { value: opt, label: opt } : opt;
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:py-1.5",
              active ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Toolbar container (search + filters + actions) ── */
export function Toolbar({ children, className }) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <CardContent className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between">{children}</CardContent>
    </Card>
  );
}

/* ── Section heading inside a card ── */
export function SectionTitle({ icon: Icon, tone: toneName = "slate", title, description, action, className }) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", tone(toneName).icon)}>
            <Icon className="size-4" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ── Empty state ── */
export function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon className="size-6" />
      </div>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ── Link-style button used in card headers ("View all →") ── */
export function LinkButton({ children, onClick, className }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className={cn("h-8 gap-1 text-xs text-primary hover:bg-blue-50 hover:text-blue-700", className)}>
      {children}
      <ArrowRight className="size-3.5" />
    </Button>
  );
}
