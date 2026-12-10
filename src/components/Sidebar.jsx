import React from 'react';
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Badge } from "./ui/badge";
import { ChevronLeft, ChevronRight, Settings, X, User, LogOut, Menu, Shield, HelpCircle, Sparkles } from "lucide-react";
import WhatsNewDialog from "./WhatsNewDialog";
import { APP_VERSION, CURRENT_RELEASE, formatReleaseDate, latestVersionForPage } from "../data/changelog";

// "What's new" is per page: remember the newest update seen on each page
const WHATS_NEW_SEEN_KEY = "ipatroller:whatsNewSeenVersion";
const seenKey = (page) => `${WHATS_NEW_SEEN_KEY}:${page || "all"}`;
const readSeenVersion = (page) => {
  try { return localStorage.getItem(seenKey(page)); } catch { return null; }
};
import { useFirebase } from "../hooks/useFirebase";
import { useAuth } from "../contexts/AuthContext";
import SidebarToggle from "./SidebarToggle";

const Sidebar = React.memo(({ 
  sidebarOpen, 
  navigationItems, 
  currentPage, 
  handleNavigation,
  isCollapsed,
  onToggleCollapsed,
  isMobile = false,
  onLogout,
  onCloseSidebar,
  onShowHelp
}) => {
  const { user } = useFirebase();
  const { isAdmin, userAccessLevel, userProfileName, userUsername, userAvatar } = useAuth();
  
  // Use Firebase user data or fallback to default
  const userInfo = user ? {
    name: userProfileName || "Administrator",
    username: userUsername || "admin",
    email: user.email || "admin@ipatroller.gov.ph",
    avatar: userAvatar || user.photoURL || null
  } : {
    name: "Administrator",
    username: "admin",
    email: "admin@ipatroller.gov.ph",
    avatar: null
  };
  
  const initials = userInfo.name.split(' ').map(n => n[0]).join('').toUpperCase();

  // What's new: only the updates of the page you are on. A dot shows until the newest
  // update for this page has been opened.
  const [whatsNewOpen, setWhatsNewOpen] = React.useState(false);
  const pageLatestVersion = latestVersionForPage(currentPage);
  const [seenVersion, setSeenVersion] = React.useState(() => readSeenVersion(currentPage));
  React.useEffect(() => { setSeenVersion(readSeenVersion(currentPage)); }, [currentPage]);
  const hasUnseenUpdate = Boolean(pageLatestVersion) && seenVersion !== pageLatestVersion;
  const openWhatsNew = () => {
    setWhatsNewOpen(true);
    if (pageLatestVersion) {
      setSeenVersion(pageLatestVersion);
      try { localStorage.setItem(seenKey(currentPage), pageLatestVersion); } catch { /* storage unavailable */ }
    }
  };
  const updatedLabel = formatReleaseDate(CURRENT_RELEASE.date);

  return (
    <TooltipProvider>
      <aside data-menu={isMobile ? "phone" : undefined} className={`flex h-dvh flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex-shrink-0
        ${isCollapsed && !isMobile ? 'w-20' : 'w-72'}
        ${isMobile ? 'block' : 'hidden md:block'}`}>
        
        {/* Header Section - Clean Modern Light */}
        <div className="relative border-b border-slate-100">
          <div className={`relative flex h-20 items-center bg-white ${
            isCollapsed && !isMobile ? 'justify-center px-4' : 'justify-between px-5'
          }`}>
            {isCollapsed && !isMobile ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button 
                    onClick={() => onToggleCollapsed && onToggleCollapsed()}
                    className="flex h-11 w-11 items-center justify-center transition-all duration-300 hover:scale-105"
                  >
                    <img 
                      src="/images/Ipatroller_Logo.png" 
                      alt="IPatroller Logo" 
                      className="h-16 w-16 object-contain drop-shadow-sm"
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>Expand navigation</p>
                </TooltipContent>
              </Tooltip>
            ) : (
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-12 w-12 items-center justify-center flex-shrink-0 rounded-xl bg-blue-50 ring-1 ring-inset ring-blue-100 p-1.5">
                  <img 
                    src="/images/Ipatroller_Logo.png" 
                    alt="IPatroller Logo" 
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="flex flex-col">
                  <h1 className="text-[10px] font-semibold text-slate-400 leading-none tracking-widest uppercase">
                    1Bataan
                  </h1>
                  <h2 className="text-lg font-bold text-slate-900 leading-tight tracking-tight mt-0.5">
                    I-Patroller
                  </h2>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation - Clean Light Theme */}
        <ScrollArea className="flex-1 py-4">
          <nav className="px-3 space-y-1">
            {(!isCollapsed || isMobile) && (
              <div className="px-3 pb-3">
                <h2 className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Main Hub
                </h2>
              </div>
            )}
            {navigationItems.map((item) => {
              const isActive = currentPage === item.id;
              const Icon = item.icon;

              const NavButton = (
                <Button
                  key={item.id}
                  variant="ghost"
                  size={isCollapsed && !isMobile ? "icon" : "default"}
                  className={`relative w-full h-10 font-medium transition-colors duration-150 group active:scale-100 ${
                    isActive 
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30 hover:from-blue-600 hover:to-indigo-600 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  } ${
                    isCollapsed && !isMobile ? 'px-2 justify-center' : 'px-3 justify-start'
                  } rounded-lg overflow-hidden`}
                  onClick={() => handleNavigation(item.id)}
                >
                  {isCollapsed && !isMobile ? (
                    <div className={`p-1.5 rounded-md transition-all duration-200 ${
                      isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'
                    }`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 min-w-0 w-full">
                      <div className={`p-1.5 rounded-md transition-all duration-200 flex-shrink-0 ${
                        isActive 
                          ? 'text-white' 
                          : 'text-slate-400 group-hover:text-slate-700'
                      }`}>
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <span className="text-sm">
                        {item.label}
                      </span>
                      
                    </div>
                  )}
                </Button>
              );

              return isCollapsed && !isMobile ? (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    {NavButton}
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              ) : NavButton;
            })}
          </nav>
        </ScrollArea>

        {/* Footer Section - Clean Light Profile */}
        <div className="p-3 border-t border-slate-100 bg-white/80 backdrop-blur-sm">
          <div className="space-y-1 mb-3">
            {/* Help & Guide — shown on pages that have a guide (Command Center) for every user */}
            {onShowHelp && (isCollapsed && !isMobile ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onShowHelp}
                    aria-label="Help & Guide"
                    className="mx-auto flex size-10 items-center justify-center rounded-xl text-emerald-600 transition-colors hover:bg-emerald-50"
                  >
                    <HelpCircle className="size-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>Help & Guide</p>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="ghost"
                className="w-full h-9 font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 px-3 justify-start rounded-lg border border-emerald-200/60 transition-all duration-200"
                onClick={onShowHelp}
              >
                <HelpCircle className="h-4 w-4 mr-2.5" />
                <span className="text-xs">Help & Guide</span>
                <span className="ml-auto text-[10px] font-medium text-emerald-600/80">Command Center</span>
              </Button>
            ))}

            {!isCollapsed && (
              <>
                <Button
                  variant="ghost"
                  className="w-full h-9 font-semibold hover:bg-blue-50 text-slate-600 hover:text-blue-700 px-3 justify-start rounded-lg transition-all duration-200"
                  onClick={openWhatsNew}
                >
                  <span className="relative mr-2.5 flex">
                    <Sparkles className="h-4 w-4 text-blue-500" />
                    {hasUnseenUpdate && (
                      <span className="absolute -right-1 -top-1 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
                    )}
                  </span>
                  <span className="text-xs">What's new</span>
                  <span className="ml-auto rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-blue-700">
                    v{APP_VERSION}
                  </span>
                </Button>

                <Button
                  variant="ghost"
                  className={`w-full h-9 font-semibold px-3 justify-start rounded-lg transition-all duration-200 ${currentPage === 'settings' ? 'bg-blue-50 text-blue-700 hover:bg-blue-50' : 'hover:bg-slate-100 text-slate-600 hover:text-slate-900'}`}
                  onClick={() => handleNavigation('settings')}
                  aria-current={currentPage === 'settings' ? 'page' : undefined}
                >
                  <Settings className={`h-4 w-4 mr-2.5 ${currentPage === 'settings' ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="text-xs">{isAdmin ? 'System Settings' : 'Account settings'}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="w-full h-9 font-semibold hover:bg-rose-50 text-slate-600 hover:text-rose-600 px-3 justify-start rounded-lg transition-all duration-200"
                  onClick={onLogout}
                >
                  <LogOut className="h-4 w-4 mr-2.5 text-slate-400" />
                  <span className="text-xs">Sign Out</span>
                </Button>
              </>
            )}
          </div>

          {/* Modern User Profile */}
          {isCollapsed && !isMobile ? (
            <div className="flex flex-col items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={openWhatsNew}
                    aria-label={`What's new — version ${APP_VERSION}`}
                    className="relative flex size-10 items-center justify-center rounded-xl text-blue-500 transition-colors hover:bg-blue-50"
                  >
                    <Sparkles className="size-5" />
                    {hasUnseenUpdate && (
                      <span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>What's new · v{APP_VERSION}</p>
                </TooltipContent>
              </Tooltip>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 hover:border-blue-400 transition-all duration-200 p-0 overflow-hidden shadow-sm hover:shadow-md">
                    <Avatar className="h-full w-full rounded-none">
                      <AvatarImage src={userInfo.avatar} alt={userInfo.name} />
                      <AvatarFallback className="text-xs font-black bg-gradient-to-br from-blue-600 to-blue-500 text-white rounded-none">{initials}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64 p-2 bg-white rounded-xl border-slate-200 shadow-xl ml-2" align="end" side="right">
                   <div className="flex items-center gap-3 p-3 mb-2 bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-lg">
                      <Avatar className="h-11 w-11 ring-2 ring-white shadow-sm">
                        <AvatarImage src={userInfo.avatar} alt={userInfo.name} />
                        <AvatarFallback className="text-sm font-black bg-gradient-to-br from-blue-600 to-blue-500 text-white">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col overflow-hidden">
                        <p className="text-sm font-black text-slate-900 truncate">{userInfo.name}</p>
                        <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide">@{userInfo.username}</p>
                      </div>
                    </div>
                  <DropdownMenuSeparator className="bg-slate-100" />
                  <DropdownMenuItem onClick={onLogout} className="rounded-md mt-1 text-rose-600 font-semibold hover:bg-rose-50 focus:bg-rose-50 focus:text-rose-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Disconnect</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={onToggleCollapsed} className="p-1.5 text-slate-400 hover:text-blue-500 transition-colors rounded-md hover:bg-slate-100">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                   <p>Expand Sidebar</p>
                </TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3 transition-colors duration-200 hover:bg-slate-50">
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11 border-2 border-white shadow-sm transition-transform duration-200 group-hover:scale-105 ring-2 ring-blue-100">
                  <AvatarImage src={userInfo.avatar} alt={userInfo.name} />
                  <AvatarFallback className="text-sm font-black bg-gradient-to-br from-blue-600 to-blue-500 text-white">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate leading-tight mb-1">{userInfo.name}</p>
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 border border-white animate-pulse"></span>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-none text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0 h-4">
                      {isAdmin ? 'SYSTEM ADMIN' : userAccessLevel}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={onToggleCollapsed}
                className="absolute top-2 right-2 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-slate-100 text-slate-400 hover:text-blue-500"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* System Version & Copyright */}
          {(!isCollapsed || isMobile) && (
            <button
              type="button"
              onClick={openWhatsNew}
              className="mt-4 block w-full rounded-lg px-2 pb-1 pt-1 text-center transition-colors hover:bg-slate-50"
              title="See what's new in this version"
            >
              <p className="mb-1 text-[10px] font-semibold uppercase leading-none tracking-wider text-slate-500">
                Version {APP_VERSION}
              </p>
              <p className="text-[10px] text-slate-400">
                Updated {updatedLabel}
              </p>
            </button>
          )}
        </div>
      </aside>
      <WhatsNewDialog open={whatsNewOpen} onOpenChange={setWhatsNewOpen} page={currentPage} canViewAll={isAdmin} />
    </TooltipProvider>
  );
});

Sidebar.displayName = 'Sidebar';

export default Sidebar;
