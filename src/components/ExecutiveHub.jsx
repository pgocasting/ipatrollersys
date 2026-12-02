import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './ui/table';
import {
  StatCard,
  Dot,
  ToneBadge,
  SearchInput,
  FilterChips,
  Toolbar,
  SectionTitle,
  EmptyState,
  LinkButton,
} from './app';
import { tone } from './app/tones';
import { cn } from '@/lib/utils';
import {
  Car,
  Shield,
  Building2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ExternalLink,
  MapPin,
  Activity,
  Clock,
  Info,
  Mountain,
  ShieldCheck,
  Ban,
  FileText,
  Layers,
  Map as MapIcon,
  ChevronRight,
} from 'lucide-react';

const DISTRICT_OPTIONS = [
  { value: 'ALL', label: 'All Districts' },
  { value: '1ST DISTRICT', label: '1st District' },
  { value: '2ND DISTRICT', label: '2nd District' },
  { value: '3RD DISTRICT', label: '3rd District' },
];

const SEVERITY_OPTIONS = [
  { value: 'ALL', label: 'All Severity' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

// Patrol status for a given daily count
const getPatrolStatus = (count, activeMin, warningCount) => {
  if (count >= activeMin) return { key: 'active', label: 'Active', tone: 'emerald', icon: CheckCircle2 };
  if (count === warningCount) return { key: 'warning', label: 'Warning', tone: 'amber', icon: AlertTriangle };
  return { key: 'inactive', label: 'Inactive', tone: 'rose', icon: XCircle };
};

const getSeverityTone = (priority) => (priority === 'High' ? 'rose' : priority === 'Medium' ? 'amber' : 'blue');

function OpenPageButton({ onNavigate, page, label }) {
  if (!onNavigate) return null;
  return (
    <Button onClick={() => onNavigate(page)} className="h-10 shrink-0 gap-1.5">
      {label}
      <ExternalLink className="size-3.5" />
    </Button>
  );
}

/* ─────────────── Phone-only helpers (below md) ─────────────── */

// Compact 2-column KPI tiles
function PhoneKpiTiles({ id, items }) {
  return (
    <div id={id} className="grid grid-cols-2 gap-2.5 md:hidden">
      {items.map(({ label, value, suffix, hint, icon: Icon, tone: toneName = 'blue', onClick }) => {
        const t = tone(toneName);
        const Comp = onClick ? 'button' : 'div';
        return (
          <Comp
            key={label}
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={cn(
              'flex min-h-[5.25rem] min-w-0 flex-col justify-between gap-1.5 rounded-2xl border bg-white p-3 text-left shadow-card',
              onClick && 'transition-transform active:scale-[0.98]'
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
              {Icon && (
                <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset', t.icon)}>
                  <Icon className="size-3.5" />
                </span>
              )}
            </span>
            <span className="block truncate text-xl font-bold leading-tight tracking-tight text-slate-900 tabular-nums">
              {value}
              {suffix && <span className="ml-0.5 text-sm font-medium text-slate-400">{suffix}</span>}
            </span>
            {hint && <span className={cn('block truncate text-xs font-medium', t.text)}>{hint}</span>}
          </Comp>
        );
      })}
    </div>
  );
}

// Sticky search + filter chips
function PhoneFilterBar({ id, search, onSearch, placeholder, options, value, onChange }) {
  return (
    <div id={id} className="sticky top-0 z-20 -mx-4 -mt-3 space-y-2 border-b bg-canvas/95 px-4 pb-2.5 pt-3 backdrop-blur md:hidden">
      <SearchInput value={search} onChange={onSearch} placeholder={placeholder} />
      <FilterChips
        options={options}
        value={value}
        onChange={onChange}
        className="flex w-full [&>button]:min-h-9 [&>button]:flex-1 [&>button]:text-[13px]"
      />
    </div>
  );
}

// Full-width "open full page" button
function PhoneOpenPageButton({ onNavigate, page, label }) {
  if (!onNavigate) return null;
  return (
    <Button variant="outline" onClick={() => onNavigate(page)} className="h-11 w-full gap-1.5 bg-white text-[15px] md:hidden">
      {label}
      <ExternalLink className="size-4" />
    </Button>
  );
}

export default function ExecutiveHub({
  activeTab,
  setActiveTab,
  activeCount,
  warningCount,
  inactiveCount,
  totalMunicipalities,
  activePercentage,
  ipatrollerPatrolData = [],
  getTotalYesterdayPatrols,
  getDashboardReferenceDate,
  municipalitiesByDistrict = {},
  commandCenterData = { barangays: [], concernTypes: [], totalReports: 0 },
  userMunicipality,
  getCurrentMonthIncidentsCount,
  getIncidentBreakdown,
  getRecentIncidentsList,
  currentMonthYearLabel,
  districtStats = [],
  onNavigate,
  ipatrollerSearch,
  setIpatrollerSearch,
  ipatrollerDistrictFilter,
  setIpatrollerDistrictFilter,
  commandCenterSearch,
  setCommandCenterSearch,
  commandCenterDistrictFilter,
  setCommandCenterDistrictFilter,
  incidentsSearch,
  setIncidentsSearch,
  incidentsSeverityFilter,
  setIncidentsSeverityFilter,
  DAILY_ACTIVE_COUNT = 14,
  DAILY_WARNING_COUNT = 13,
  userAccessLevel,
  quarryData
}) {
  const refDateObj = getDashboardReferenceDate?.() || { date: new Date(), dayIndex: 0 };
  const refDate = refDateObj.date;
  const refIndex = refDateObj.dayIndex;
  const yesterdayPatrolTotal = getTotalYesterdayPatrols ? getTotalYesterdayPatrols() : 0;
  const incidentsCount = getCurrentMonthIncidentsCount ? getCurrentMonthIncidentsCount() : 0;
  const incidentBreakdown = getIncidentBreakdown ? getIncidentBreakdown() : { types: [], severity: [] };
  const recentIncidents = getRecentIncidentsList ? getRecentIncidentsList() : [];
  const severityCount = (level) => incidentBreakdown.severity?.find(s => s.level === level)?.count || 0;

  const getDayCount = (item) =>
    (item && item.data && Array.isArray(item.data) && refIndex >= 0 && refIndex < item.data.length)
      ? (item.data[refIndex] !== null && item.data[refIndex] !== undefined ? item.data[refIndex] : 0)
      : 0;

  /* ─────────────── Quarry monitoring users ─────────────── */
  if (userAccessLevel === 'quarry-monitoring' && quarryData) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Sites" value={quarryData.totalSites} icon={Mountain} tone="blue" />
        <StatCard label="Active Sites" value={quarryData.activeSites} icon={Activity} tone="emerald" />
        <StatCard label="Compliant" value={quarryData.compliantSites} icon={ShieldCheck} tone="indigo" />
        <StatCard label="Violations" value={quarryData.violations} icon={Ban} tone="rose" />
      </div>
    );
  }

  const topConcerns = commandCenterData.concernTypes.slice(0, 5);
  const topConcernMax = Math.max(...topConcerns.map(c => c.count || 1), 1);
  const allConcernMax = Math.max(...commandCenterData.concernTypes.map(c => c.count || 1), 1);

  const filteredPatrolData = ipatrollerPatrolData.filter(item => {
    const matchesSearch = !ipatrollerSearch || item.municipality.toLowerCase().includes(ipatrollerSearch.toLowerCase());
    const matchesDistrict = ipatrollerDistrictFilter === 'ALL' || item.district === ipatrollerDistrictFilter;
    return matchesSearch && matchesDistrict;
  });

  const filteredBarangays = commandCenterData.barangays.filter(b => {
    const name = (b.name || b.barangay || '').toLowerCase();
    const muni = (b.municipality || '').toLowerCase();
    const search = commandCenterSearch.toLowerCase();
    const matchesSearch = !search || name.includes(search) || muni.includes(search);
    const matchesDistrict = commandCenterDistrictFilter === 'ALL' || b.district === commandCenterDistrictFilter;
    return matchesSearch && matchesDistrict;
  });

  const filteredIncidents = recentIncidents
    .filter(inc => {
      const query = incidentsSearch.toLowerCase();
      const matchesSearch = !query ||
        (inc.incidentType && inc.incidentType.toLowerCase().includes(query)) ||
        (inc.description && inc.description.toLowerCase().includes(query)) ||
        (inc.location && inc.location.toLowerCase().includes(query)) ||
        (inc.municipality && inc.municipality.toLowerCase().includes(query));
      const matchesSev = incidentsSeverityFilter === 'ALL' ||
        (inc.priority && inc.priority.toLowerCase() === incidentsSeverityFilter.toLowerCase());
      return matchesSearch && matchesSev;
    })
    .slice(0, 30);

  const modules = [
    {
      key: 'ipatroller', icon: Car, tone: 'blue', title: 'I-Patroller Operations',
      description: 'Daily patrol quotas for all 12 Bataan municipalities — compliance, warning thresholds and district breakdown.',
      cta: 'Explore I-Patroller',
    },
    {
      key: 'commandcenter', icon: Building2, tone: 'violet', title: 'Command Center Reports',
      description: 'Registry of barangay reports, concern classifications, public assistance and municipal response tracking.',
      cta: 'Explore Command Center',
    },
    {
      key: 'incidents', icon: AlertTriangle, tone: 'rose', title: 'Public Safety Incidents',
      description: 'Traffic violations, accidents, disturbances and emergency dispatches with severity grading.',
      cta: 'Explore Incidents',
    },
  ];

  return (
    <div className="w-full pb-4 md:pb-12">
      {/* ═══════════════ TAB 1: OVERVIEW ═══════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4 md:space-y-6">
          {/* Hero */}
          <Card className="relative gap-0 overflow-hidden border-0 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 py-0 text-white shadow-elevated">
            <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-blue-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 size-64 rounded-full bg-indigo-500/10 blur-3xl" />
            <CardContent className="relative flex flex-col gap-4 p-4 sm:p-8 md:gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-2">
                <Badge variant="outline" className="hidden border-white/15 bg-white/10 text-blue-100 md:inline-flex">
                  <MapIcon className="size-3" /> 1Bataan Peninsula · {currentMonthYearLabel}
                </Badge>
                <h2 className="text-lg font-bold tracking-tight sm:text-3xl">Provincial operations at a glance</h2>
                <p className="hidden text-sm leading-relaxed text-slate-300 md:block">
                  Daily municipal patrols, barangay weekly reports and public-safety incidents in one view.
                </p>
              </div>
              <div className="grid w-full grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/5 py-3 backdrop-blur md:py-4 lg:w-auto">
                {[
                  { v: activeCount, l: 'Active munis', c: 'text-emerald-400' },
                  { v: yesterdayPatrolTotal, l: 'Patrols yesterday', c: 'text-blue-300' },
                  { v: incidentsCount, l: 'Incidents', c: 'text-rose-300' },
                ].map((s) => (
                  <div key={s.l} className="px-2 text-center sm:px-5">
                    <p className={cn('text-xl font-bold tabular-nums md:text-2xl', s.c)}>{s.v}</p>
                    <p className="mt-0.5 text-xs font-medium leading-tight text-slate-400 md:text-[11px]">{s.l}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* KPIs: phone tiles */}
          <PhoneKpiTiles
            id="dash-phone-overview-kpis"
            items={[
              { label: 'Patrol compliance', value: activeCount, suffix: `/${totalMunicipalities || 12}`, hint: `${activePercentage ? activePercentage.toFixed(0) : 0}% active`, icon: Car, tone: 'emerald', onClick: () => setActiveTab('ipatroller') },
              { label: 'Patrols yesterday', value: yesterdayPatrolTotal.toLocaleString(), hint: 'Target: 168', icon: Shield, tone: 'blue', onClick: () => setActiveTab('ipatroller') },
              { label: 'CC reports', value: commandCenterData.totalReports ? commandCenterData.totalReports.toLocaleString() : '0', hint: `${commandCenterData.barangays.length} barangays`, icon: Building2, tone: 'violet', onClick: () => setActiveTab('commandcenter') },
              { label: 'Incidents', value: incidentsCount, hint: `${severityCount('High')} high priority`, icon: AlertTriangle, tone: 'rose', onClick: () => setActiveTab('incidents') },
            ]}
          />

          {/* KPIs */}
          <div className="hidden grid-cols-1 gap-4 sm:grid-cols-2 md:grid xl:grid-cols-4">
            <StatCard
              label="Patrol compliance"
              value={activeCount}
              suffix={`/${totalMunicipalities || 12}`}
              hint={`${activePercentage ? activePercentage.toFixed(0) : 0}% of municipalities active`}
              icon={Car}
              tone="emerald"
              onClick={() => setActiveTab('ipatroller')}
              footer={<><Dot tone="amber">{warningCount} warning</Dot><Dot tone="rose">{inactiveCount} inactive</Dot></>}
            />
            <StatCard
              label="Total patrols (yesterday)"
              value={yesterdayPatrolTotal.toLocaleString()}
              hint="Target: 168 (14/day × 12 munis)"
              icon={Shield}
              tone="blue"
              onClick={() => setActiveTab('ipatroller')}
              footer={<span>Across 3 districts</span>}
            />
            <StatCard
              label="Command Center reports"
              value={commandCenterData.totalReports ? commandCenterData.totalReports.toLocaleString() : '0'}
              hint="Total barangay reports"
              icon={Building2}
              tone="violet"
              onClick={() => setActiveTab('commandcenter')}
              footer={<span>{commandCenterData.barangays.length} barangays · {commandCenterData.concernTypes.length} types</span>}
            />
            <StatCard
              label="Reported incidents"
              value={incidentsCount}
              hint="Logged this month"
              icon={AlertTriangle}
              tone="rose"
              onClick={() => setActiveTab('incidents')}
              footer={<Dot tone="rose">{severityCount('High')} high priority</Dot>}
            />
          </div>

          {/* Modules: phone list */}
          <Card id="dash-phone-modules" className="gap-0 overflow-hidden py-0 md:hidden">
            <ul className="divide-y">
              {modules.map((m) => {
                const t = tone(m.tone);
                const Icon = m.icon;
                return (
                  <li key={m.key} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setActiveTab(m.key)}
                      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors active:bg-slate-50"
                    >
                      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', t.icon)}>
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-slate-900">{m.title}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">{m.cta}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-slate-400" />
                    </button>
                    {onNavigate && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onNavigate(m.key)}
                        aria-label={`Open ${m.title} page`}
                        className="mr-2 size-10 shrink-0 text-slate-400 hover:text-slate-900"
                      >
                        <ExternalLink className="size-4" />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Modules */}
          <div className="hidden grid-cols-1 gap-4 md:grid md:grid-cols-3">
            {modules.map((m) => {
              const t = tone(m.tone);
              const Icon = m.icon;
              return (
                <Card key={m.key} className="gap-0 py-0">
                  <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
                    <div>
                      <div className={cn('mb-4 flex size-10 items-center justify-center rounded-xl ring-1 ring-inset', t.icon)}>
                        <Icon className="size-5" />
                      </div>
                      <h3 className="font-semibold text-slate-900">{m.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{m.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" onClick={() => setActiveTab(m.key)} className="gap-1.5">
                        {m.cta}
                        <ArrowRight className="size-3.5" />
                      </Button>
                      {onNavigate && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onNavigate(m.key)}
                          title="Open full page"
                          aria-label={`Open ${m.title} page`}
                          className="text-slate-400 hover:text-slate-900"
                        >
                          <ExternalLink className="size-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* District performance + Top concerns */}
          <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
            <Card className="gap-4 py-4 md:gap-6 md:py-6">
              <CardHeader className="px-4 md:px-6">
                <SectionTitle
                  icon={MapPin}
                  tone="emerald"
                  title="District patrol performance"
                  description="Active municipalities by legislative district"
                  action={<LinkButton onClick={() => setActiveTab('ipatroller')}>Details</LinkButton>}
                />
              </CardHeader>
              <CardContent className="space-y-3 px-4 md:px-6">
                {districtStats.length === 0 && <EmptyState icon={MapPin} title="No district data yet" />}
                {districtStats.map((dist, idx) => (
                  <div key={idx} className="rounded-xl border bg-slate-50/60 p-3.5 md:p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">{dist.name}</span>
                      <span className="text-[13px] font-medium text-muted-foreground tabular-nums md:text-xs">
                        {dist.active}/{dist.total} active · {dist.percentage}%
                      </span>
                    </div>
                    <Progress value={(dist.active / (dist.total || 4)) * 100} indicatorClassName="bg-emerald-500" />
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground md:text-[11px]">
                      <Dot tone="emerald">{dist.active} active (≥14)</Dot>
                      <Dot tone="amber">{dist.warning || 0} warning (13)</Dot>
                      <Dot tone="rose">{dist.inactive || 0} inactive (≤12)</Dot>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="gap-4 py-4 md:gap-6 md:py-6">
              <CardHeader className="px-4 md:px-6">
                <SectionTitle
                  icon={Activity}
                  tone="violet"
                  title="Top reported concerns"
                  description="Command Center issue distribution"
                  action={<LinkButton onClick={() => setActiveTab('commandcenter')}>All concerns</LinkButton>}
                />
              </CardHeader>
              <CardContent className="space-y-4 px-4 md:px-6">
                {topConcerns.length === 0 && <EmptyState icon={Activity} title="No concerns reported yet" />}
                {topConcerns.map((concern, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">{idx + 1}</span>
                        <span className="truncate font-medium text-slate-700">{concern.type}</span>
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">{concern.count}</span>
                    </div>
                    <Progress value={Math.min((concern.count / topConcernMax) * 100, 100)} indicatorClassName="bg-violet-500" className="h-1.5" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ═══════════════ TAB 2: I-PATROLLER ═══════════════ */}
      {activeTab === 'ipatroller' && (
        <div className="space-y-4 md:space-y-6">
          <PhoneFilterBar
            id="dash-phone-patrol-filters"
            search={ipatrollerSearch}
            onSearch={setIpatrollerSearch}
            placeholder="Search municipality…"
            options={DISTRICT_OPTIONS}
            value={ipatrollerDistrictFilter}
            onChange={setIpatrollerDistrictFilter}
          />
          <Toolbar className="hidden md:flex">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput
                value={ipatrollerSearch}
                onChange={setIpatrollerSearch}
                placeholder="Search municipality (e.g. Hermosa, Balanga, Bagac)…"
                className="sm:max-w-sm"
              />
              <FilterChips options={DISTRICT_OPTIONS} value={ipatrollerDistrictFilter} onChange={setIpatrollerDistrictFilter} />
            </div>
            <OpenPageButton onNavigate={onNavigate} page="ipatroller" label="Full I-Patroller page" />
          </Toolbar>

          <PhoneKpiTiles
            id="dash-phone-patrol-kpis"
            items={[
              { label: 'Active (≥14)', value: activeCount, hint: 'Target achieved', icon: CheckCircle2, tone: 'emerald' },
              { label: 'Warning (13)', value: warningCount, hint: 'Near target', icon: AlertTriangle, tone: 'amber' },
              { label: 'Inactive (≤12)', value: inactiveCount, hint: 'Follow-up', icon: XCircle, tone: 'rose' },
              { label: 'Patrols yesterday', value: yesterdayPatrolTotal, hint: 'Province-wide', icon: Car, tone: 'blue' },
            ]}
          />

          <div className="hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
            <StatCard label="Active (≥14)" value={activeCount} hint="Standard target achieved" icon={CheckCircle2} tone="emerald" />
            <StatCard label="Warning (13)" value={warningCount} hint="Near target threshold" icon={AlertTriangle} tone="amber" />
            <StatCard label="Inactive (≤12)" value={inactiveCount} hint="Follow-up required" icon={XCircle} tone="rose" />
            <StatCard label="Patrols yesterday" value={yesterdayPatrolTotal} hint="Province-wide total" icon={Car} tone="blue" />
          </div>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-4 py-4 md:px-6 md:py-5">
              <CardTitle>Municipalities performance registry</CardTitle>
              <CardDescription>
                Patrols on {refDate.toDateString()} vs provincial benchmark (14 patrols/day)
              </CardDescription>
              <CardAction>
                <Badge variant="outline">12 municipalities</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="p-0">
              <ul id="dash-phone-patrol-list" className="divide-y md:hidden">
                {filteredPatrolData.length === 0 && (
                  <li>
                    <EmptyState icon={Car} title="No municipalities match" description="Try another search or district filter." />
                  </li>
                )}
                {filteredPatrolData.map((item, idx) => {
                  const yesterdayPatrols = getDayCount(item);
                  const status = getPatrolStatus(yesterdayPatrols, DAILY_ACTIVE_COUNT, DAILY_WARNING_COUNT);
                  const totalMonthly = item.data ? item.data.reduce((acc, v) => acc + (Number(v) || 0), 0) : 0;
                  const progressPercent = Math.min(Math.round((yesterdayPatrols / 14) * 100), 100);

                  return (
                    <li key={idx} className="space-y-2 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-slate-900">{item.municipality}</p>
                          <p className="truncate text-[13px] text-muted-foreground">
                            {item.district} · {totalMonthly.toLocaleString()} this month
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className={cn('text-xl font-bold tabular-nums', tone(status.tone).text)}>{yesterdayPatrols}</span>
                          <ToneBadge tone={status.tone} icon={status.icon}>{status.label}</ToneBadge>
                        </div>
                      </div>
                      <Progress value={progressPercent} indicatorClassName={tone(status.tone).bar} className="h-1.5" />
                    </li>
                  );
                })}
              </ul>
              <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Municipality</TableHead>
                    <TableHead>District</TableHead>
                    <TableHead className="text-center">Yesterday</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Daily quota</TableHead>
                    <TableHead className="pr-6 text-right">Monthly total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatrolData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <EmptyState icon={Car} title="No municipalities match" description="Try another search or district filter." />
                      </TableCell>
                    </TableRow>
                  )}
                  {filteredPatrolData.map((item, idx) => {
                    const yesterdayPatrols = getDayCount(item);
                    const status = getPatrolStatus(yesterdayPatrols, DAILY_ACTIVE_COUNT, DAILY_WARNING_COUNT);
                    const totalMonthly = item.data ? item.data.reduce((acc, v) => acc + (Number(v) || 0), 0) : 0;
                    const progressPercent = Math.min(Math.round((yesterdayPatrols / 14) * 100), 100);

                    return (
                      <TableRow key={idx}>
                        <TableCell className="pl-6 font-semibold text-slate-900">
                          <span className="flex items-center gap-2">
                            <Building2 className="size-4 text-slate-400" />
                            {item.municipality}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="font-medium">{item.district}</Badge>
                        </TableCell>
                        <TableCell className={cn('text-center text-base font-bold tabular-nums', tone(status.tone).text)}>
                          {yesterdayPatrols}
                        </TableCell>
                        <TableCell>
                          <ToneBadge tone={status.tone} icon={status.icon}>{status.label}</ToneBadge>
                        </TableCell>
                        <TableCell className="min-w-[180px]">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
                              <span>{yesterdayPatrols}/14 patrols</span>
                              <span>{progressPercent}%</span>
                            </div>
                            <Progress value={progressPercent} indicatorClassName={tone(status.tone).bar} className="h-1.5" />
                          </div>
                        </TableCell>
                        <TableCell className="pr-6 text-right font-semibold text-slate-900">
                          {totalMonthly.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Object.entries(municipalitiesByDistrict).map(([distName, munis], idx) => {
              const distItems = ipatrollerPatrolData.filter(item => item.district === distName);
              const activeMunis = distItems.filter(item => getDayCount(item) >= DAILY_ACTIVE_COUNT);

              return (
                <Card key={idx} className="gap-4">
                  <CardHeader className="border-b px-4 pb-4 md:px-6">
                    <CardTitle className="text-[15px] md:text-sm">{distName}</CardTitle>
                    <CardAction>
                      <ToneBadge tone="blue">{activeMunis.length}/{munis.length} active</ToneBadge>
                    </CardAction>
                  </CardHeader>
                  <CardContent className="space-y-1.5 px-4 md:px-6">
                    {munis.map((muniName, mIdx) => {
                      const item = ipatrollerPatrolData.find(d => d.municipality === muniName && d.district === distName);
                      const count = getDayCount(item);
                      const status = getPatrolStatus(count, DAILY_ACTIVE_COUNT, DAILY_WARNING_COUNT);

                      return (
                        <div key={mIdx} className="flex min-h-11 items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[15px] md:min-h-0 md:text-sm">
                          <span className="font-medium text-slate-700">{muniName}</span>
                          <span className="flex items-center gap-2">
                            <span className="font-semibold tabular-nums text-slate-900">{count}</span>
                            <span className="text-[13px] text-muted-foreground md:text-xs">patrols</span>
                            <span className={cn('size-2 rounded-full', tone(status.tone).bar)} title={status.label} />
                          </span>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-blue-600" />
            <div className="space-y-1 text-blue-900">
              <p className="font-semibold">Provincial patrol standards</p>
              <p className="text-blue-800"><span className="font-semibold text-emerald-700">Active (14+):</span> fully compliant with the daily minimum.</p>
              <p className="text-blue-800"><span className="font-semibold text-amber-700">Warning (13):</span> one patrol short of standard.</p>
              <p className="text-blue-800"><span className="font-semibold text-rose-700">Inactive (0–12 or no entry):</span> under target; requires follow-up.</p>
            </div>
          </div>

          <PhoneOpenPageButton onNavigate={onNavigate} page="ipatroller" label="Open full I-Patroller page" />
        </div>
      )}

      {/* ═══════════════ TAB 3: COMMAND CENTER ═══════════════ */}
      {activeTab === 'commandcenter' && (
        <div className="space-y-4 md:space-y-6">
          <PhoneFilterBar
            id="dash-phone-command-filters"
            search={commandCenterSearch}
            onSearch={setCommandCenterSearch}
            placeholder="Search barangay or municipality…"
            options={DISTRICT_OPTIONS}
            value={commandCenterDistrictFilter}
            onChange={setCommandCenterDistrictFilter}
          />
          <Toolbar className="hidden md:flex">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput
                value={commandCenterSearch}
                onChange={setCommandCenterSearch}
                placeholder="Search barangay or municipality…"
                className="sm:max-w-sm"
              />
              <FilterChips options={DISTRICT_OPTIONS} value={commandCenterDistrictFilter} onChange={setCommandCenterDistrictFilter} />
            </div>
            <OpenPageButton onNavigate={onNavigate} page="commandcenter" label="Full Command Center page" />
          </Toolbar>

          <PhoneKpiTiles
            id="dash-phone-command-kpis"
            items={[
              { label: 'Total reports', value: commandCenterData.totalReports ? commandCenterData.totalReports.toLocaleString() : '0', hint: 'Weekly entries', icon: FileText, tone: 'violet' },
              { label: 'Barangays', value: commandCenterData.barangays.length, hint: 'Registered', icon: MapPin, tone: 'blue' },
              { label: 'Concern types', value: commandCenterData.concernTypes.length, hint: 'Categories', icon: Layers, tone: 'emerald' },
              { label: 'Coverage', value: <span className="text-base">{userMunicipality || 'All municipalities'}</span>, hint: 'Jurisdiction', icon: MapIcon, tone: 'slate' },
            ]}
          />

          <div className="hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
            <StatCard label="Total reports" value={commandCenterData.totalReports ? commandCenterData.totalReports.toLocaleString() : '0'} hint="Weekly report entries" icon={FileText} tone="violet" />
            <StatCard label="Registered barangays" value={commandCenterData.barangays.length} hint="Coverage across Bataan" icon={MapPin} tone="blue" />
            <StatCard label="Concern types" value={commandCenterData.concernTypes.length} hint="Classified categories" icon={Layers} tone="emerald" />
            <StatCard label="Coverage" value={<span className="block text-base leading-tight sm:text-xl">{userMunicipality || 'All municipalities'}</span>} hint="Jurisdiction" icon={MapIcon} tone="slate" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
            <Card className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b px-4 py-4 md:px-6 md:py-5">
                <CardTitle>Barangays registry</CardTitle>
                <CardDescription>Report counts and latest activity</CardDescription>
                <CardAction><Badge variant="secondary">{commandCenterData.barangays.length} barangays</Badge></CardAction>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[60vh] divide-y overflow-y-auto md:max-h-[500px]">
                  {filteredBarangays.length === 0 && <EmptyState icon={MapPin} title="No barangays match" />}
                  {filteredBarangays.map((barangay, bIdx) => (
                    <div key={bIdx} className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors sm:px-6 hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate text-[15px] font-semibold text-slate-900 md:text-sm">
                          <MapPin className="size-3.5 shrink-0 text-primary" />
                          {barangay.name || barangay.barangay}
                        </p>
                        <p className="ml-5.5 mt-0.5 text-[13px] text-muted-foreground md:text-xs">
                          {barangay.municipality} · {barangay.district}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Badge variant={barangay.reports > 0 ? 'default' : 'secondary'}>
                          {barangay.reports} {barangay.reports === 1 ? 'report' : 'reports'}
                        </Badge>
                        <span className="text-xs text-muted-foreground md:text-[10px]">Last: {barangay.lastReport}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b px-4 py-4 md:px-6 md:py-5">
                <CardTitle>Concern types ranking</CardTitle>
                <CardDescription>How often each concern is reported</CardDescription>
                <CardAction><Badge variant="secondary">{commandCenterData.concernTypes.length} types</Badge></CardAction>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4 md:max-h-[500px] md:p-6">
                  {commandCenterData.concernTypes.length === 0 && <EmptyState icon={Layers} title="No concern types yet" />}
                  {commandCenterData.concernTypes.map((concern, cIdx) => (
                    <div key={cIdx} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">{cIdx + 1}</span>
                          <span className="truncate font-medium text-slate-700">{concern.type}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">{concern.count}</span>
                      </div>
                      <Progress value={Math.min((concern.count / allConcernMax) * 100, 100)} indicatorClassName="bg-violet-500" className="h-1.5" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <PhoneOpenPageButton onNavigate={onNavigate} page="commandcenter" label="Open full Command Center page" />
        </div>
      )}

      {/* ═══════════════ TAB 4: INCIDENTS ═══════════════ */}
      {activeTab === 'incidents' && (
        <div className="space-y-4 md:space-y-6">
          <PhoneFilterBar
            id="dash-phone-incident-filters"
            search={incidentsSearch}
            onSearch={setIncidentsSearch}
            placeholder="Search type, location…"
            options={SEVERITY_OPTIONS}
            value={incidentsSeverityFilter}
            onChange={setIncidentsSeverityFilter}
          />
          <Toolbar className="hidden md:flex">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput
                value={incidentsSearch}
                onChange={setIncidentsSearch}
                placeholder="Search type, location, description…"
                className="sm:max-w-sm"
              />
              <FilterChips options={SEVERITY_OPTIONS} value={incidentsSeverityFilter} onChange={setIncidentsSeverityFilter} />
            </div>
            <OpenPageButton onNavigate={onNavigate} page="incidents" label="Full Incidents page" />
          </Toolbar>

          <PhoneKpiTiles
            id="dash-phone-incident-kpis"
            items={[
              { label: 'Total incidents', value: incidentsCount, hint: currentMonthYearLabel, icon: AlertTriangle, tone: 'rose' },
              { label: 'High priority', value: severityCount('High'), hint: 'Critical', icon: XCircle, tone: 'rose' },
              { label: 'Medium priority', value: severityCount('Medium'), hint: 'Standard', icon: AlertTriangle, tone: 'amber' },
              { label: 'Low priority', value: severityCount('Low'), hint: 'Routine', icon: Info, tone: 'blue' },
            ]}
          />

          <div className="hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
            <StatCard label="Total incidents" value={incidentsCount} hint={currentMonthYearLabel} icon={AlertTriangle} tone="rose" />
            <StatCard label="High priority" value={severityCount('High')} hint="Critical response" icon={XCircle} tone="rose" />
            <StatCard label="Medium priority" value={severityCount('Medium')} hint="Standard response" icon={AlertTriangle} tone="amber" />
            <StatCard label="Low priority" value={severityCount('Low')} hint="Advisory / routine" icon={Info} tone="blue" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
            <Card className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b px-4 py-4 md:px-6 md:py-5">
                <CardTitle>Incident types</CardTitle>
                <CardDescription>Distribution by classification</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[60vh] divide-y overflow-y-auto md:max-h-[520px]">
                  {(!incidentBreakdown.types || incidentBreakdown.types.length === 0) && <EmptyState icon={Layers} title="No incident types yet" />}
                  {incidentBreakdown.types?.map((type, tIdx) => (
                    <div key={tIdx} className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-[15px] sm:px-6 md:min-h-0 md:text-sm">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="size-2 shrink-0 rounded-full bg-rose-500" />
                        <span className="truncate font-medium text-slate-700">{type.name}</span>
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">{type.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="gap-0 overflow-hidden py-0 lg:col-span-2">
              <CardHeader className="border-b px-4 py-4 md:px-6 md:py-5">
                <CardTitle>Recent incident reports</CardTitle>
                <CardDescription>Latest 30 matching reports</CardDescription>
                <CardAction>
                  <ToneBadge tone="emerald"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" /> Live</ToneBadge>
                </CardAction>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[60vh] divide-y overflow-y-auto md:max-h-[520px]">
                  {filteredIncidents.length === 0 && (
                    <EmptyState
                      icon={AlertTriangle}
                      title={recentIncidents.length === 0 ? 'No recent incidents recorded' : 'No incidents match'}
                      description={recentIncidents.length === 0 ? undefined : 'Try another search or severity filter.'}
                    />
                  )}
                  {filteredIncidents.map((incident, incIdx) => {
                    const rawDate = incident.when || incident.date || incident.createdAt || incident.timestamp;
                    const incDate = rawDate ? new Date(rawDate.toDate ? rawDate.toDate() : rawDate) : null;

                    return (
                      <div key={incIdx} className="space-y-1.5 px-4 py-3.5 transition-colors hover:bg-slate-50 md:px-6 md:py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-slate-900 md:text-sm">{incident.incidentType || 'General Incident'}</span>
                          <ToneBadge tone={getSeverityTone(incident.priority || 'Medium')}>{incident.priority || 'Medium'}</ToneBadge>
                          {incident.status && <Badge variant="secondary" className="font-medium">{incident.status}</Badge>}
                        </div>
                        <p className="line-clamp-2 text-sm text-muted-foreground">{incident.description || 'No description recorded'}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[13px] text-slate-500 md:text-xs md:text-slate-400">
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" />
                            {incident.location ? `${incident.location}, ` : ''}{incident.municipality || 'Bataan'}
                          </span>
                          {incDate && !isNaN(incDate.getTime()) && (
                            <span className="flex items-center gap-1">
                              <Clock className="size-3" />
                              {incDate.toLocaleDateString()} {incDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <PhoneOpenPageButton onNavigate={onNavigate} page="incidents" label="Open full Incidents page" />
        </div>
      )}
    </div>
  );
}
