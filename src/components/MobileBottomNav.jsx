import React, { useLayoutEffect, useRef, useState } from "react";
import { LayoutGrid, LayoutDashboard, CarFront, Command, TriangleAlert, BarChart3, User, ScrollText, HelpCircle, UserCog, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

// Short names that fit under an icon on a phone
const PAGE_META = {
  dashboard: { label: "Dashboard", icon: LayoutDashboard },
  ipatroller: { label: "Patrol", icon: CarFront },
  commandcenter: { label: "Command", icon: Command },
  incidents: { label: "Incidents", icon: TriangleAlert },
  reports: { label: "Reports", icon: BarChart3 },
  users: { label: "Users", icon: User },
  logs: { label: "Logs", icon: ScrollText },
};

const MAX_PAGES = 4;

// Bar geometry (px). The notch is a smooth U dipped into the top edge, centred.
const BAR_H = 66;
const NOTCH_HALF = 62; // half the notch width at the top edge
const NOTCH_DEPTH = 44; // how far the notch dips into the bar
const FAB = 58; // centre button diameter
const NOTCH_GAP = 4; // space between the button and the bottom of the notch
const PAD_TOP = 8; // top padding of the row of tabs (pt-2)

// Outline of the bar: a pill with a concave notch in the middle of the top edge
function barPath(w) {
  const h = BAR_H;
  const r = h / 2;
  const cx = w / 2;
  const a = cx - NOTCH_HALF;
  const b = cx + NOTCH_HALF;
  const d = NOTCH_DEPTH;
  return [
    `M ${r} 0`,
    `L ${a} 0`,
    // left shoulder → bottom of the notch (flat tangents at both ends = no corners)
    `C ${a + 20} 0 ${cx - 40} ${d} ${cx} ${d}`,
    // bottom of the notch → right shoulder
    `C ${cx + 40} ${d} ${b - 20} 0 ${b} 0`,
    `L ${w - r} 0`,
    `A ${r} ${r} 0 0 1 ${w - r} ${h}`,
    `L ${r} ${h}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    "Z",
  ].join(" ");
}

// Only the notch curve (for the blue glow line along it)
function notchPath(w) {
  const cx = w / 2;
  const a = cx - NOTCH_HALF;
  const b = cx + NOTCH_HALF;
  const d = NOTCH_DEPTH;
  return `M ${a} 0 C ${a + 20} 0 ${cx - 40} ${d} ${cx} ${d} C ${cx + 40} ${d} ${b - 20} 0 ${b} 0`;
}

// A tiny tap buzz on phones that support it (ignored elsewhere)
const tapFeedback = () => {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not supported */
  }
};

function NavTab({ label, icon: Icon, active, onClick }) {
  return (
    <li className="min-w-0 flex-1">
      <button
        type="button"
        onClick={() => {
          tapFeedback();
          onClick();
        }}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl px-0.5 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50 motion-reduce:transition-none",
          active ? "text-[#2459ED]" : "text-[#94A3B8] hover:text-[#64748B]"
        )}
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full transition-[background-color,transform] duration-300 group-active:scale-90 motion-reduce:transition-none",
            active && "bg-[#DBEAFE]/70"
          )}
        >
          <Icon
            strokeWidth={2}
            className={cn("size-[1.35rem] shrink-0 transition-transform duration-300 motion-reduce:transition-none", active && "scale-110")}
          />
        </span>
        <span className={cn("max-w-full truncate text-[11px] leading-none tracking-tight", active ? "font-bold" : "font-semibold")}>
          {label}
        </span>
      </button>
    </li>
  );
}

/**
 * Phone-only bottom bar (hidden from md up, where the sidebar is used).
 * A glass pill with a concave notch in the middle that holds a floating round button:
 *  - users who have the Dashboard: the round button is the Dashboard (icon only),
 *    "Menu" is the last tab, and a page's main action (`primaryAction`, e.g.
 *    "Add report" on Incidents) floats as a small round button above the bar;
 *  - everyone else: the round button runs the page's main action when it has one
 *    (Menu is then a tab), otherwise it opens the Menu.
 * Menu = full sidebar: Settings, What's new, Sign out and any pages that didn't fit.
 */
export default function MobileBottomNav({ navigationItems = [], currentPage, onNavigate, onOpenMenu, onShowHelp, canOpenSettings = true, primaryAction }) {
  const barRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [ripple, setRipple] = useState(0);

  // The notch shape is drawn for the bar's real width
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return undefined;
    const update = () => setWidth(el.offsetWidth);
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toTab = (item) => ({
    key: item.id,
    label: PAGE_META[item.id]?.label || item.label,
    icon: PAGE_META[item.id]?.icon || item.icon,
    active: currentPage === item.id,
    onClick: () => onNavigate(item.id),
  });
  const openMenu = () => onOpenMenu?.();
  const menuTab = { key: "menu", label: "Menu", icon: Menu, active: false, onClick: openMenu };

  const dashboardItem = navigationItems.find((item) => item.id === "dashboard");
  const otherItems = navigationItems.filter((item) => item.id !== "dashboard");

  let center;
  let tabs;
  let floatingAction = null;
  if (dashboardItem) {
    // Dashboard in the middle (icon only); 3 pages + Menu around it (2 on each side)
    center = { label: "Dashboard", icon: LayoutGrid, active: currentPage === "dashboard", onClick: () => onNavigate("dashboard") };
    tabs = [...otherItems.slice(0, MAX_PAGES - 1).map(toTab), menuTab];
    floatingAction = primaryAction || null;
  } else {
    const pages = otherItems.slice(0, MAX_PAGES).map(toTab);
    const extras = [];
    if (pages.length <= 2 && onShowHelp) {
      extras.push({ key: "help", label: "Help", icon: HelpCircle, active: false, onClick: onShowHelp });
    }
    if (pages.length <= 2 && canOpenSettings) {
      extras.push({ key: "settings", label: "Account", icon: UserCog, active: currentPage === "settings", onClick: () => onNavigate("settings") });
    }
    center = primaryAction
      ? { label: primaryAction.label, icon: primaryAction.icon, active: false, onClick: primaryAction.onClick }
      : { label: "Menu", icon: Menu, active: false, onClick: openMenu };
    tabs = primaryAction ? [...pages, ...extras, menuTab] : [...pages, ...extras];
  }

  const half = Math.ceil(tabs.length / 2);
  const left = tabs.slice(0, half);
  const right = tabs.slice(half);
  const CenterIcon = center.icon;
  const FloatingIcon = floatingAction?.icon;
  const outline = width ? barPath(width) : "";

  return (
    <>
      {/* Page action (e.g. Add report) when the round button is the Dashboard */}
      {floatingAction && (
        <button
          type="button"
          onClick={() => {
            tapFeedback();
            floatingAction.onClick();
          }}
          aria-label={floatingAction.label}
          title={floatingAction.label}
          className="fixed right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-40 flex size-[3.25rem] items-center justify-center rounded-full bg-gradient-to-b from-[#3B82F6] to-[#2459ED] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_22px_-6px_rgba(36,89,237,0.6)] outline-none transition-transform duration-200 hover:scale-105 focus-visible:ring-4 focus-visible:ring-[#DBEAFE] active:scale-90 motion-reduce:transition-none md:hidden"
        >
          {FloatingIcon && <FloatingIcon strokeWidth={2.4} className="size-6" />}
        </button>
      )}

      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-40 md:hidden"
      >
        <div ref={barRef} className="relative mx-auto max-w-lg" style={{ height: BAR_H }}>
          {width > 0 && (
            <>
              {/* Glass: blurs what scrolls underneath, cut to the notched shape */}
              <div
                aria-hidden="true"
                className="absolute inset-0 backdrop-blur-xl backdrop-saturate-150"
                style={{ clipPath: `path('${outline}')`, WebkitClipPath: `path('${outline}')` }}
              />
              {/* Surface, soft shadows and the blue glow along the notch */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
                width={width}
                height={BAR_H}
                viewBox={`0 0 ${width} ${BAR_H}`}
              >
                <defs>
                  <linearGradient id="ipn-surface" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#F5F7FC" stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient id="ipn-notch" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0" />
                    <stop offset="30%" stopColor="#3B82F6" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#2459ED" stopOpacity="1" />
                    <stop offset="70%" stopColor="#3B82F6" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                  </linearGradient>
                  <filter id="ipn-shadow" x="-10%" y="-60%" width="120%" height="240%">
                    <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#2459ED" floodOpacity="0.16" />
                    <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.07" />
                  </filter>
                  <filter id="ipn-blur" x="-20%" y="-50%" width="140%" height="200%">
                    <feGaussianBlur stdDeviation="3" />
                  </filter>
                </defs>
                <path d={outline} fill="url(#ipn-surface)" filter="url(#ipn-shadow)" />
                {/* Neumorphic edge: light rim on top */}
                <path d={outline} fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.5" />
                <path d={outline} fill="none" stroke="#CBD5E1" strokeOpacity="0.45" strokeWidth="0.75" />
                {/* Blue neon line following the notch */}
                <path d={notchPath(width)} fill="none" stroke="url(#ipn-notch)" strokeWidth="6" strokeLinecap="round" filter="url(#ipn-blur)" opacity="0.55" />
                <path d={notchPath(width)} fill="none" stroke="url(#ipn-notch)" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </>
          )}

          <div className="relative flex h-full items-stretch px-2 pb-1.5 pt-2">
            <ul className="flex min-w-0 flex-1 items-stretch">
              {left.map(({ key, ...t }) => <NavTab key={key} {...t} />)}
            </ul>

            {/* Space for the notch; the round button floats in it */}
            <div className="relative shrink-0" style={{ width: NOTCH_HALF * 2 - 8 }}>
              <div
                className="ipn-float absolute left-1/2 -ml-[29px]"
                style={{ top: NOTCH_DEPTH - NOTCH_GAP - FAB - PAD_TOP, width: FAB, height: FAB }}
              >
                {/* Soft blue glow and a thin halo ring */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "ipn-glow pointer-events-none absolute -inset-3 rounded-full bg-[#3B82F6] blur-xl",
                    center.active ? "opacity-70" : "opacity-45"
                  )}
                />
                <span aria-hidden="true" className="pointer-events-none absolute -inset-[5px] rounded-full border border-[#3B82F6]/25" />
                {ripple > 0 && (
                  <span key={ripple} aria-hidden="true" className="ipn-ripple pointer-events-none absolute inset-0 rounded-full bg-[#3B82F6] opacity-0" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    tapFeedback();
                    setRipple((n) => n + 1);
                    center.onClick();
                  }}
                  aria-label={center.label}
                  aria-current={center.active ? "page" : undefined}
                  title={center.label}
                  className={cn(
                    "group relative flex size-full items-center justify-center overflow-hidden rounded-full text-white outline-none transition-[transform,box-shadow] duration-300 hover:scale-105 focus-visible:ring-4 focus-visible:ring-[#DBEAFE] active:scale-95 motion-reduce:transition-none",
                    "bg-[radial-gradient(circle_at_32%_25%,#5B9BFF_0%,#3B82F6_32%,#2459ED_68%,#1A44C9_100%)]",
                    center.active
                      ? "shadow-[inset_0_2px_3px_rgba(255,255,255,0.45),inset_0_-4px_8px_rgba(17,40,140,0.35),0_14px_26px_-8px_rgba(36,89,237,0.85),0_4px_8px_-2px_rgba(15,23,42,0.18)]"
                      : "shadow-[inset_0_2px_3px_rgba(255,255,255,0.4),inset_0_-4px_8px_rgba(17,40,140,0.3),0_12px_22px_-8px_rgba(36,89,237,0.7),0_3px_6px_-2px_rgba(15,23,42,0.15)]"
                  )}
                >
                  {/* Glossy highlight */}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-1 h-[45%] rounded-full bg-gradient-to-b from-white/35 to-transparent" />
                  <CenterIcon
                    strokeWidth={2.4}
                    className="relative size-[1.65rem] drop-shadow-[0_1px_1.5px_rgba(15,23,90,0.35)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </button>
              </div>
            </div>

            <ul className="flex min-w-0 flex-1 items-stretch">
              {right.map(({ key, ...t }) => <NavTab key={key} {...t} />)}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}
