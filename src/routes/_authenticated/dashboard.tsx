import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { LogOut, Search } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/site/DashboardSidebar";
import { NotificationBell } from "@/components/site/NotificationBell";
import { CommandSearch, useSearchHotkey } from "@/components/site/CommandSearch";
import { useState } from "react";
import { UserAvatar } from "@/components/brand/UserAvatar";
import { useAuth } from "@/hooks/use-auth";
import * as authService from "@/services/authService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardLayout,
});

function DashboardLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";
  const [searchOpen, setSearchOpen] = useState(false);
  useSearchHotkey(setSearchOpen);

  const name = user?.name ?? user?.email?.split("@")[0] ?? "Aspirant";

  return (
    <SidebarProvider>
      <div className="min-h-screen w-full flex bg-background">
        <DashboardSidebar isAdmin={!!isAdmin} />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 h-16 bg-background/80 backdrop-blur-xl border-b border-border flex items-center gap-3 px-4 lg:px-6">
            <SidebarTrigger />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-10 max-w-md flex-1 items-center gap-2 rounded-full border border-border bg-muted/50 px-4 text-sm text-muted-foreground transition hover:border-primary/40 hover:text-foreground md:flex"
            >
              <Search className="h-4 w-4" />
              <span className="flex-1 text-left">Search exams, tests, current affairs…</span>
              <kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-semibold">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted md:hidden"
            >
              <Search className="h-5 w-5" />
            </button>
            <div className="ml-auto flex items-center gap-2">
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 hover:bg-muted">
                    <UserAvatar user={user} className="h-8 w-8" eager />
                    <span className="hidden sm:inline text-sm font-medium">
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
                  <DropdownMenuItem
                    onSelect={() => {
                      authService.logout();
                      navigate({ to: "/" });
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 p-4 lg:p-8">
            <Outlet />
          </main>
          <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
        </div>
      </div>
    </SidebarProvider>
  );
}
