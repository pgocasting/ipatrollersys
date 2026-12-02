import React from "react";
import { Home, Car, Command, AlertTriangle, BarChart3, User, ScrollText, HelpCircle, UserCog, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

// Short names that fit under an icon on a phone
const PAGE_META = {
  dashboard: { label: "Home", icon: Home },
  ipatroller: { label: "Patrol", icon: Car },
  commandcenter: { label: "Command", icon: Command },
  incidents: { label: "Incidents", icon: AlertTriangle },
  reports: { label: "Reports", icon: BarChart3 },
  users: { label: "Users", icon: User },
  logs: { label: "Logs", icon: ScrollText },
};

const MAX_PAGES = 4;

/**
 * Phone-only bar fixed to the bottom of the screen (hidden from md up).
 * Shows the user's pages (up to 4); users with few pages also get Help (when the
 * page has a guide) and Account. "Menu" opens the full sidebar (Settings, What's new,
 * Sign out, and any pages that didn't fit).
 */
export default function MobileBottomNav({ navigationItems = [], currentPage, onNavigate, onOpenMenu, onShowHelp, canOpenSettings = true }) {
  const pages = navigationItems.slice(0, MAX_PAGES).map((item) => ({
    key: item.id,
    label: PAGE_META[item.id]?.label || item.label,
    icon: PAGE_META[item.id]?.icon || item.icon,
    active: currentPage === item.id,
    onClick: () => onNavigate(item.id),
  }));

  const extras = [];
  if (pages.length <= 2 && onShowHelp) {
    extras.push({ key: "help", label: "Help", icon: HelpCircle, active: false, onClick: onShowHelp });
  }
  if (pages.length <= 2 && canOpenSettings) {
    extras.push({ key: "settings", label: "Account", icon: UserCog, active: currentPage === "settings", onClick: () => onNavigate("settings") });
  }

  const items = [
    ...pages,
    ...extras,
    { key: "menu", label: "Menu", icon: Menu, active: false, onClick: onOpenMenu },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 rounded-full bg-slate-900/92 p-1.5 shadow-[0_16px_36px_-12px_rgba(15,23,42,0.6)] ring-1 ring-white/10 backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto flex h-12 max-w-lg items-stretch gap-1">
        {items.map(({ key, label, icon: Icon, active, onClick }) => (
          <li key={key} className={cn("min-w-0 transition-[flex-grow] duration-300 ease-out", active ? "flex-[2.2]" : "flex-1")}>
            <button
              type="button"
              onClick={onClick}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              className={cn(
                "flex h-full w-full items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-semibold transition-all duration-300 active:scale-95",
                active
                  ? "bg-white text-slate-900 shadow-md"
                  : "flex-col gap-0.5 text-slate-400 active:bg-white/10"
              )}
            >
              <Icon className={cn("shrink-0", active ? "size-[1.15rem] text-blue-600" : "size-5")} />
              {active ? (
                <span className="truncate">{label}</span>
              ) : (
                <span className="max-w-full truncate text-[10px] font-medium leading-none">{label}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
