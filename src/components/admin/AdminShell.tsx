import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Eye,
  BookOpen,
  CalendarClock,
  FileText,
  Keyboard,
  Flag,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  Settings,
  TerminalSquare,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/brand/UserAvatar";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/site/Logo";
import { NotificationBell } from "@/components/site/NotificationBell";
import { SearchTrigger, useSearchHotkey } from "@/components/site/CommandSearch";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { AdminCommandSearch } from "./AdminCommandSearch";
import { SIDEBAR_ITEM_CLASS, SIDEBAR_MENU_CLASS } from "@/components/site/sidebar-styles";
import { getUser } from "@/lib/auth-store";
import * as authService from "@/services/authService";
import { AdminBreadcrumbs, BreadcrumbsProvider } from "./breadcrumbs";

type NavItem = { to: string; label: string; icon: LucideIcon; exact?: boolean };

// Same flat list style as the student DashboardSidebar. Pages and Media are
// left out: nothing on the student site reads them yet (their routes still
// exist under /admin-dashboard/*). Settings holds the WhatsApp / Telegram
// links and contact email used by the site's "Join Our Groups" chat button.
const NAV: NavItem[] = [
  { to: "/admin-dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin-dashboard/exams", label: "Exams", icon: BookOpen },
  { to: "/admin-dashboard/current-affairs", label: "Current Affairs", icon: Newspaper },
  { to: "/admin-dashboard/pdfs", label: "Study Material", icon: FileText },
  { to: "/admin-dashboard/typing", label: "Typing Tests", icon: Keyboard },
  { to: "/admin-dashboard/exam-alerts", label: "Exam Alerts", icon: CalendarClock },
  { to: "/admin-dashboard/users", label: "Users", icon: Users },
  { to: "/admin-dashboard/reports", label: "Reports", icon: Flag },
  { to: "/admin-dashboard/messages", label: "Messages", icon: Mail },
  { to: "/admin-dashboard/notifications", label: "Notifications", icon: Bell },
  { to: "/admin-dashboard/scripts", label: "Scripts", icon: TerminalSquare },
  { to: "/admin-dashboard/settings", label: "Settings", icon: Settings },
];

export function AdminShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  // useAuth re-renders on "gp-auth-change", so a new avatar shows here at once.
  const { user: liveUser } = useAuth();
  const user = liveUser ?? getUser();
  const name = user?.name || user?.email?.split("@")[0] || "Admin";
  const [searchOpen, setSearchOpen] = useState(false);
  useSearchHotkey(setSearchOpen);

  const logOut = () => {
    authService.logout();
    navigate({ to: "/auth", search: { mode: "login" } });
  };

  const isActive = (item: NavItem) =>
    item.exact
      ? pathname === item.to || pathname === `${item.to}/`
      : pathname === item.to || pathname.startsWith(`${item.to}/`);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar collapsible="icon">
          <SidebarHeader className="border-b border-sidebar-border px-4 py-3">
            <Logo size="h-9" boxClassName="py-1.5 justify-start" to="/admin-dashboard" />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className={SIDEBAR_MENU_CLASS}>
                  {NAV.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item)}
                        tooltip={item.label}
                        className={SIDEBAR_ITEM_CLASS}
                      >
                        <Link to={item.to as never} className="flex items-center gap-3">
                          <item.icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <AdminSidebarFooter />
        </Sidebar>

        <div className="flex min-w-0 flex-1 flex-col">
          <BreadcrumbsProvider>
            <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl lg:px-6">
              <SidebarTrigger />
              <SearchTrigger
                onOpen={() => setSearchOpen(true)}
                label="Search admin sections…"
              />
              <div className="ml-auto flex items-center gap-2">
                <NotificationBell />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-muted">
                      <UserAvatar user={user} className="h-8 w-8" eager />
                      <span className="hidden text-sm font-medium sm:inline">
                        {name.split(" ")[0]}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="flex items-center gap-3 font-normal">
                      <UserAvatar user={user} className="h-10 w-10" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {user?.email}
                        </span>
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => navigate({ to: "/admin-dashboard/profile" })}>
                      <User className="mr-2 h-4 w-4" /> My profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={logOut}>
                      <LogOut className="mr-2 h-4 w-4" /> Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </header>
            <main className="w-full flex-1 p-4 lg:p-8">
              <AdminBreadcrumbs className="mb-4" />
              <Outlet />
            </main>
            <AdminCommandSearch open={searchOpen} onOpenChange={setSearchOpen} items={NAV} />
          </BreadcrumbsProvider>
        </div>
      </div>
    </SidebarProvider>
  );
}

/** Footer card, like the student sidebar's: a way over to the student view. */
function AdminSidebarFooter() {
  const { state } = useSidebar();
  if (state === "collapsed") return null;
  return (
    <SidebarFooter className="p-3">
      <Card className="border-primary/20 bg-primary/5 p-3 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10">
          <Eye className="h-7 w-7 text-primary" />
        </div>
        <div className="mt-2 font-display text-sm font-semibold">See what students see</div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Open the student dashboard with your account.
        </p>
        <Button asChild size="sm" className="mt-3 w-full">
          <Link to="/dashboard">Student dashboard</Link>
        </Button>
      </Card>
    </SidebarFooter>
  );
}
