import React from "react";
import { LayoutGrid, LayoutDashboard, CarFront, Command, TriangleAlert, BarChart3, User, ScrollText, HelpCircle, UserCog, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import DraggableFab from "./app/DraggableFab";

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
          "flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 outline-none transition-colors duration-150 focus-visible:text-[#2563EB] active:opacity-60",
          active ? "text-[#2563EB]" : "text-[#A3A3A3]"
        )}
      >
        <Icon strokeWidth={active ? 2.2 : 1.8} className="size-[1.35rem] shrink-0" />
        <span className={cn("max-w-full truncate text-[11px] leading-none", active ? "font-semibold" : "font-medium")}>
          {label}
        </span>
      </button>
    </li>
  );
}

/**
 * Phone-only bottom bar (hidden from md up, where the sidebar is used).
 * Minimalist: a plain white bar with a hairline on top and a flat black square button in the
 * middle (blue when it is the current page); the active tab is blue:
 *  - users who have the Dashboard: the middle button is the Dashboard (icon only),
 *    "Menu" is the last tab, and a page's main action (`primaryAction`, e.g.
 *    "Add report" on Incidents) is a draggable round button above the bar;
 *  - everyone else: the middle button runs the page's main action when it has one
 *    (Menu is then a tab), otherwise it opens the Menu.
 * Menu = full sidebar: Settings, What's new, Sign out and any pages that didn't fit.
 */
export default function MobileBottomNav({ navigationItems = [], currentPage, onNavigate, onOpenMenu, onShowHelp, canOpenSettings = true, primaryAction }) {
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

  return (
    <>
      {/* Page action (e.g. Add report) when the middle button is the Dashboard: draggable, icon only */}
      {floatingAction && (
        <DraggableFab icon={floatingAction.icon} label={floatingAction.label} onClick={floatingAction.onClick} storageKey={`nav-action:${currentPage}`} />
      )}

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ECECEC] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto flex h-16 max-w-lg items-stretch px-1">
          <ul className="flex min-w-0 flex-1 items-stretch">
            {left.map(({ key, ...t }) => <NavTab key={key} {...t} />)}
          </ul>

          <div className="flex shrink-0 items-center justify-center px-2">
            <button
              type="button"
              onClick={() => {
                tapFeedback();
                center.onClick();
              }}
              aria-label={center.label}
              aria-current={center.active ? "page" : undefined}
              title={center.label}
              className={cn(
                "flex size-11 items-center justify-center rounded-xl outline-none transition-[transform,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-[#2563EB]/50 focus-visible:ring-offset-2 active:scale-95",
                center.active ? "bg-[#2563EB] text-white" : "bg-[#111111] text-white"
              )}
            >
              <CenterIcon strokeWidth={2} className="size-5" />
            </button>
          </div>

          <ul className="flex min-w-0 flex-1 items-stretch">
            {right.map(({ key, ...t }) => <NavTab key={key} {...t} />)}
          </ul>
        </div>
      </nav>
    </>
  );
}
