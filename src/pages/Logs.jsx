import React, { useState, useEffect, useCallback } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { getAdminAccessLogs } from "../utils/adminLogger";
import { getUserActivityLogs } from "../utils/universalLogger";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { PageHeader, PageBody, StatCard, ToneBadge, SearchInput, FilterChips, Toolbar, EmptyState } from "../components/app";
import {
  ScrollText,
  RefreshCw,
  Search,
  Filter,
  Download,
  ChevronDown,
  LogIn,
  LogOut,
  Navigation,
  Shield,
  User,
  Settings,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle,
  Activity,
  BarChart3,
  Loader2,
} from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ACTION_META = {
  USER_LOGIN:         { label: "Login",           theme: "emerald", icon: LogIn },
  USER_LOGOUT:        { label: "Logout",          theme: "red",     icon: LogOut },
  ADMIN_LOGIN:        { label: "Admin Login",     theme: "blue",    icon: Shield },
  ADMIN_LOGOUT:       { label: "Admin Logout",    theme: "red",     icon: Shield },
  PAGE_NAVIGATION:    { label: "Navigation",      theme: "indigo",  icon: Navigation },
  REPORT_ACCESS:      { label: "Report Access",   theme: "sky",     icon: BarChart3 },
  SETTINGS_CHANGE:    { label: "Settings Change", theme: "orange",  icon: Settings },
  USER_MANAGEMENT_CREATE_USER: { label: "User Created",  theme: "emerald", icon: User },
  USER_MANAGEMENT_UPDATE_USER: { label: "User Updated",  theme: "amber",   icon: User },
  USER_MANAGEMENT_DELETE_USER: { label: "User Deleted",  theme: "red",     icon: User },
  DATA_ACCESS:        { label: "Data Access",     theme: "slate",   icon: FileText },
};

const getActionMeta = (action) => {
  if (!action) return { label: action, theme: "slate", icon: Activity };
  // Exact match
  if (ACTION_META[action]) return ACTION_META[action];
  // Prefix match
  for (const key of Object.keys(ACTION_META)) {
    if (action.startsWith(key.split("_")[0])) return ACTION_META[key] || {};
  }
  return { label: action.replace(/_/g, " "), theme: "slate", icon: Activity };
};

const formatTimestamp = (ts) => {
  if (!ts) return "—";
  let date;
  if (ts?.toDate) date = ts.toDate();
  else if (ts?.seconds) date = new Date(ts.seconds * 1000);
  else date = new Date(ts);
  if (isNaN(date)) return "—";
  return date.toLocaleString("en-PH", {
    month: "short", day: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: true,
  });
};

const formatTimestampRelative = (ts) => {
  if (!ts) return "—";
  let date;
  if (ts?.toDate) date = ts.toDate();
  else if (ts?.seconds) date = new Date(ts.seconds * 1000);
  else date = new Date(ts);
  if (isNaN(date)) return "—";
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatTimestamp(ts);
};


// Map legacy theme names in ACTION_META to the shared tone palette
const THEME_TONE = {
  emerald: "emerald",
  red: "rose",
  blue: "blue",
  indigo: "indigo",
  sky: "blue",
  orange: "amber",
  amber: "amber",
  purple: "violet",
  slate: "slate",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function ActionBadge({ action }) {
  const meta = getActionMeta(action);
  const Icon = meta.icon || Activity;
  return (
    <ToneBadge tone={THEME_TONE[meta.theme] || "slate"} icon={Icon} className="whitespace-nowrap">
      {meta.label || action}
    </ToneBadge>
  );
}

function LogRow({ log, source }) {
  const user = log.userInfo || {};
  const displayName = user.firstName && user.lastName
    ? `${user.firstName} ${user.lastName}`
    : user.email || "Unknown";

  return (
    <TableRow>
      <TableCell className="min-w-[140px] px-4 py-3">
        <div className="text-sm font-semibold text-slate-800">{formatTimestampRelative(log.timestamp)}</div>
        <div className="mt-0.5 text-xs text-slate-400">{formatTimestamp(log.timestamp)}</div>
      </TableCell>
      <TableCell className="px-4 py-3">
        <ActionBadge action={log.action} />
      </TableCell>
      <TableCell className="px-4 py-3">
        <div className="text-sm font-semibold text-slate-900">{displayName}</div>
        <div className="mt-0.5 text-xs text-slate-400">{user.email}</div>
        {user.municipality && <div className="mt-0.5 text-[11px] font-medium text-slate-500">{user.municipality}</div>}
      </TableCell>
      <TableCell className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">
        <Badge variant="outline" className="border-blue-200 bg-blue-50 font-semibold capitalize text-blue-700">
          {user.accessLevel || user.role || "—"}
        </Badge>
      </TableCell>
      <TableCell className="max-w-[160px] px-4 py-3">
        <span className="block truncate font-mono text-xs font-medium text-indigo-600">{log.page || "—"}</span>
      </TableCell>
      <TableCell className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">
        <ToneBadge tone={source === "admin" ? "amber" : "emerald"}>
          {source === "admin" ? "Admin" : "Activity"}
        </ToneBadge>
      </TableCell>
    </TableRow>
  );
}

// Phone layout: one card per log entry (the table is used from sm up)
function LogCard({ log, source }) {
  const user = log.userInfo || {};
  const displayName = user.firstName && user.lastName
    ? `${user.firstName} ${user.lastName}`
    : user.email || "Unknown";

  return (
    <li className="space-y-2 px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <ActionBadge action={log.action} />
        <div className="shrink-0 text-right">
          <div className="text-[13px] font-semibold text-slate-800">{formatTimestampRelative(log.timestamp)}</div>
          <div className="mt-0.5 text-xs text-slate-400">{formatTimestamp(log.timestamp)}</div>
        </div>
      </div>
      <div className="min-w-0">
        <div className="truncate text-[15px] font-semibold text-slate-900">{displayName}</div>
        {user.email && <div className="truncate text-[13px] text-slate-500">{user.email}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="border-blue-200 bg-blue-50 font-semibold capitalize text-blue-700">
          {user.accessLevel || user.role || "—"}
        </Badge>
        <ToneBadge tone={source === "admin" ? "amber" : "emerald"}>
          {source === "admin" ? "Admin" : "Activity"}
        </ToneBadge>
        {user.municipality && <span className="text-xs font-medium text-slate-500">{user.municipality}</span>}
      </div>
      {log.page && (
        <div className="truncate font-mono text-[13px] font-medium text-indigo-600">{log.page}</div>
      )}
    </li>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Logs({ onLogout, onNavigate, currentPage }) {
  const { isAdmin } = useAuth();

  const [adminLogs, setAdminLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all"); // "all" | "admin" | "activity"
  const [actionFilter, setActionFilter] = useState("all");
  const [municipalityFilter, setMunicipalityFilter] = useState("all");
  const [limitCount, setLimitCount] = useState(100);
  const [showPhoneFilters, setShowPhoneFilters] = useState(false); // phone-only filter panel

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [aLogs, uLogs] = await Promise.all([
        getAdminAccessLogs(limitCount),
        getUserActivityLogs(limitCount),
      ]);
      setAdminLogs(aLogs.map(l => ({ ...l, _source: "admin" })));
      setActivityLogs(uLogs.map(l => ({ ...l, _source: "activity" })));
      setLastRefreshed(new Date());
    } catch (e) {
      setError("Failed to load logs. Please try again.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [limitCount]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Merge and sort all logs by timestamp desc
  const allLogs = [...adminLogs, ...activityLogs].sort((a, b) => {
    const getMs = (ts) => {
      if (!ts) return 0;
      if (ts?.toDate) return ts.toDate().getTime();
      if (ts?.seconds) return ts.seconds * 1000;
      return new Date(ts).getTime();
    };
    return getMs(b.timestamp) - getMs(a.timestamp);
  });

  // Deduplicate: same user + action + page within 2 seconds = same event
  const deduped = allLogs.filter((log, idx, arr) => {
    if (idx === 0) return true;
    const prev = arr[idx - 1];
    const getMs = (ts) => {
      if (!ts) return 0;
      if (ts?.toDate) return ts.toDate().getTime();
      if (ts?.seconds) return ts.seconds * 1000;
      return new Date(ts).getTime();
    };
    const timeDiff = Math.abs(getMs(log.timestamp) - getMs(prev.timestamp));
    const sameUser = log.userInfo?.email === prev.userInfo?.email;
    const sameAction = log.action === prev.action;
    const samePage = log.page === prev.page;
    return !(timeDiff < 2000 && sameUser && sameAction && samePage);
  });

  // Unique actions and municipalities for filter dropdown
  const uniqueActions = [...new Set(deduped.map(l => l.action))].sort();
  const uniqueMunicipalities = [...new Set(deduped.map(l => l.userInfo?.municipality).filter(Boolean))].sort();

  // Apply filters
  const filtered = deduped.filter(log => {
    if (sourceFilter !== "all" && log._source !== sourceFilter) return false;
    if (actionFilter !== "all" && log.action !== actionFilter) return false;
    
    const userMuni = log.userInfo?.municipality || "";
    if (municipalityFilter !== "all" && userMuni !== municipalityFilter) return false;
    
    if (search) {
      const q = search.toLowerCase();
      const user = log.userInfo || {};
      const haystack = [
        user.email, user.firstName, user.lastName, user.username,
        user.municipality, log.action, log.page, log.url
      ].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  // Export CSV
  const exportCSV = () => {
    const rows = [
      ["Timestamp", "Action", "User Email", "Name", "Access Level", "Page", "Municipality", "Source"].join(","),
      ...filtered.map(l => {
        const u = l.userInfo || {};
        return [
          formatTimestamp(l.timestamp),
          l.action || "",
          u.email || "",
          `${u.firstName || ""} ${u.lastName || ""}`.trim(),
          u.accessLevel || "",
          l.page || "",
          u.municipality || "",
          l._source || "",
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(",");
      }),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ipatroller-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Stats
  const loginCount = deduped.filter(l => l.action === "USER_LOGIN" || l.action === "ADMIN_LOGIN").length;
  const todayCount = deduped.filter(l => {
    const getMs = (ts) => ts?.toDate ? ts.toDate().getTime() : ts?.seconds ? ts.seconds * 1000 : 0;
    return Date.now() - getMs(l.timestamp) < 86400000;
  }).length;


  const sourceOptions = [
    { value: "all", label: "All sources" },
    { value: "admin", label: "Admin logs" },
    { value: "activity", label: "Activity logs" },
  ];

  // Phone-only helpers (UI only)
  const LIMIT_STEPS = [50, 100, 250, 500];
  const nextLimit = LIMIT_STEPS.find(n => n > limitCount);
  const activePhoneFilters = (sourceFilter !== "all" ? 1 : 0) + (actionFilter !== "all" ? 1 : 0) + (municipalityFilter !== "all" ? 1 : 0);

  return (
    <Layout onLogout={onLogout} onNavigate={onNavigate} currentPage={currentPage}>
      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Header ── */}
        <PageHeader
          icon={ScrollText}
          eyebrow={
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5" />
              {lastRefreshed
                ? `Last updated ${formatTimestampRelative({ toDate: () => lastRefreshed })}`
                : "Loading…"}
            </span>
          }
          title="System Logs"
          description="Admin access and user activity across the system."
          className="[&_h1+p]:hidden md:[&_h1+p]:block"
          actions={
            <>
              <Button variant="outline" onClick={exportCSV} disabled={loading || filtered.length === 0} className="hidden md:inline-flex">
                <Download />
                Export CSV
              </Button>
              <Button onClick={fetchLogs} disabled={loading} className="hidden md:inline-flex">
                <RefreshCw className={loading ? "animate-spin" : ""} />
                Refresh
              </Button>
              {/* Phone-only compact actions */}
              <div id="logs-phone-actions" className="grid w-full grid-cols-2 gap-2 md:hidden">
                <Button variant="outline" onClick={exportCSV} disabled={loading || filtered.length === 0} className="h-10">
                  <Download />
                  Export CSV
                </Button>
                <Button onClick={fetchLogs} disabled={loading} className="h-10">
                  <RefreshCw className={loading ? "animate-spin" : ""} />
                  Refresh
                </Button>
              </div>
            </>
          }
        />

        <PageBody className="space-y-3 pt-0 md:space-y-6 md:pt-6">
          {/* ── Phone-only sticky search + filters ── */}
          <div id="logs-phone-filters" className="sticky top-0 z-20 -mx-4 space-y-2 border-b bg-canvas/95 px-4 pb-2.5 pt-3 backdrop-blur md:hidden">
            <div className="flex items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search user, action, page…"
                className="flex-1"
              />
              <Button
                type="button"
                variant={showPhoneFilters || activePhoneFilters > 0 ? "default" : "outline"}
                className="relative size-10 shrink-0 p-0"
                onClick={() => setShowPhoneFilters(v => !v)}
                aria-expanded={showPhoneFilters}
                aria-label="Filters"
              >
                <Filter className="size-4" />
                {activePhoneFilters > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{activePhoneFilters}</span>
                )}
              </Button>
            </div>
            {showPhoneFilters && (
              <div className="space-y-2">
                <FilterChips options={sourceOptions} value={sourceFilter} onChange={setSourceFilter} className="w-full [&>button]:min-h-9 [&>button]:flex-1" />
                <div className="grid grid-cols-2 gap-2">
                  <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger className="col-span-2 h-10 w-full bg-white">
                      <SelectValue placeholder="All actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All actions</SelectItem>
                      {uniqueActions.filter(Boolean).map(a => (
                        <SelectItem key={a} value={a}>{a.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={municipalityFilter} onValueChange={setMunicipalityFilter}>
                    <SelectTrigger className="h-10 w-full min-w-0 bg-white">
                      <SelectValue placeholder="All municipalities" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All municipalities</SelectItem>
                      {uniqueMunicipalities.map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={String(limitCount)} onValueChange={(v) => { setLimitCount(Number(v)); }}>
                    <SelectTrigger className="h-10 w-full min-w-0 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="50">Last 50</SelectItem>
                      <SelectItem value="100">Last 100</SelectItem>
                      <SelectItem value="250">Last 250</SelectItem>
                      <SelectItem value="500">Last 500</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          {/* ── Phone-only compact stats ── */}
          <div id="logs-phone-stats" className="grid grid-cols-4 gap-2 md:hidden">
            {[
              { label: "Total", value: deduped.length, cls: "text-blue-700" },
              { label: "24 hrs", value: todayCount, cls: "text-emerald-700" },
              { label: "Logins", value: loginCount, cls: "text-indigo-700" },
              { label: "Shown", value: filtered.length, cls: "text-violet-700" },
            ].map(s => (
              <div key={s.label} className="rounded-xl border bg-white px-1.5 py-2 text-center shadow-xs">
                <p className={"text-base font-bold tabular-nums " + s.cls}>{s.value.toLocaleString()}</p>
                <p className="text-[11px] font-medium text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {/* ── Stat Cards ── */}
          <div className="hidden grid-cols-2 gap-3 sm:gap-4 md:grid xl:grid-cols-4">
            <StatCard label="Total logs" value={deduped.length.toLocaleString()} icon={ScrollText} tone="blue" />
            <StatCard label="Last 24 hours" value={todayCount.toLocaleString()} icon={Activity} tone="emerald" />
            <StatCard label="Login events" value={loginCount.toLocaleString()} icon={LogIn} tone="indigo" />
            <StatCard label="Showing" value={filtered.length.toLocaleString()} icon={CheckCircle} tone="violet" />
          </div>

          {/* ── Filters ── */}
          <Toolbar className="hidden md:flex">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by user, action, page…"
              className="md:max-w-sm"
            />
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <FilterChips options={sourceOptions} value={sourceFilter} onChange={setSourceFilter} className="col-span-2 w-full justify-between sm:w-auto sm:justify-start [&>button]:flex-1 sm:[&>button]:flex-none" />
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="col-span-2 h-10 w-full bg-white sm:h-9 sm:w-[170px]">
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All actions</SelectItem>
                  {uniqueActions.filter(Boolean).map(a => (
                    <SelectItem key={a} value={a}>{a.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={municipalityFilter} onValueChange={setMunicipalityFilter}>
                <SelectTrigger className="h-10 w-full min-w-0 bg-white sm:h-9 sm:w-[180px]">
                  <SelectValue placeholder="All municipalities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All municipalities</SelectItem>
                  {uniqueMunicipalities.map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(limitCount)} onValueChange={(v) => { setLimitCount(Number(v)); }}>
                <SelectTrigger className="h-10 w-full min-w-0 bg-white sm:h-9 sm:w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">Last 50</SelectItem>
                  <SelectItem value="100">Last 100</SelectItem>
                  <SelectItem value="250">Last 250</SelectItem>
                  <SelectItem value="500">Last 500</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Toolbar>

          {/* ── Table ── */}
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-4 py-3 sm:px-5 md:py-4 [.border-b]:pb-3 md:[.border-b]:pb-4">
              <CardTitle className="text-base">Log entries</CardTitle>
              <CardDescription className="hidden md:block">Newest first, duplicate events within 2 seconds are merged.</CardDescription>
              <CardAction>
                <Badge variant="secondary" className="tabular-nums">{filtered.length.toLocaleString()}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-sm text-muted-foreground">
                  <Loader2 className="size-8 animate-spin text-primary" />
                  <p>Loading logs…</p>
                </div>
              ) : error ? (
                <EmptyState
                  icon={AlertCircle}
                  title={error}
                  className="[&>div:first-child]:bg-rose-50 [&>div:first-child]:text-rose-500"
                  action={
                    <Button onClick={fetchLogs}>
                      <RefreshCw />
                      Retry
                    </Button>
                  }
                />
              ) : filtered.length === 0 ? (
                <EmptyState icon={ScrollText} title="No logs match your filters." />
              ) : (
                <>
                <ul id="logs-phone-list" className="divide-y md:hidden">
                  {filtered.map(log => (
                    <LogCard key={log.id} log={log} source={log._source} />
                  ))}
                </ul>
                <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-4">Time</TableHead>
                      <TableHead className="px-4">Action</TableHead>
                      <TableHead className="px-4">User</TableHead>
                      <TableHead className="hidden px-4 sm:table-cell">Access level</TableHead>
                      <TableHead className="px-4">Page</TableHead>
                      <TableHead className="hidden px-4 sm:table-cell">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(log => (
                      <LogRow key={log.id} log={log} source={log._source} />
                    ))}
                  </TableBody>
                </Table>
                </div>
                </>
              )}
            </CardContent>
            <div className="border-t bg-slate-50/60 px-4 py-3 text-center text-[13px] text-muted-foreground sm:px-5 md:text-right md:text-xs">
              Showing <strong className="font-semibold text-slate-700">{filtered.length}</strong> of{" "}
              <strong className="font-semibold text-slate-700">{deduped.length}</strong> total log entries
              {nextLimit && !loading && !error && (
                <Button
                  id="logs-phone-load-more"
                  type="button"
                  variant="outline"
                  className="mt-2.5 h-11 w-full bg-white text-[15px] md:hidden"
                  onClick={() => setLimitCount(nextLimit)}
                >
                  <ChevronDown />
                  Load more (last {nextLimit})
                </Button>
              )}
            </div>
          </Card>
        </PageBody>
      </div>
    </Layout>
  );
}
