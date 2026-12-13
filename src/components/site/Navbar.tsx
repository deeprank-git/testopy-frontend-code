import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Menu, X, LogOut, LayoutDashboard, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { useAuth } from "@/hooks/use-auth";
import * as authService from "@/services/authService";
import * as searchService from "@/services/searchService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/" as const, label: "Home" },
  { to: "/exams" as const, label: "Exams" },
  { to: "/current-affairs" as const, label: "Current Affairs" },
  { to: "/pdfs" as const, label: "Study Material" },
  { to: "/typing" as const, label: "Typing Test" },
  // { to: "/exam-info" as const, label: "Exam Info" },
  { to: "/about-us" as const, label: "About Us" },
];

export function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => { setMounted(true); }, []);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate({ to: "/exams", search: { q: query } as never });
  };

  const showSearchResults = searchFocused && query.trim().length > 1;

  useEffect(() => {
    if (showSearchResults && formRef.current) {
      const r = formRef.current.getBoundingClientRect();
      setDropdownRect({ top: r.bottom + 4, left: r.left, width: r.width });
    } else {
      setDropdownRect(null);
    }
  }, [showSearchResults]);
  const { data: searchRes, isLoading: searchLoading } = useQuery({
    queryKey: ["nav-search", query],
    queryFn: () => searchService.search(query.trim()),
    enabled: showSearchResults,
  });
  const searchData = searchRes?.data as
    | { categories: any[]; tests: any[]; testSeries: any[]; currentAffairs: any[] }
    | undefined;
  const mockTests = searchData?.tests?.filter((t: any) => t.paperType !== "previous_year") ?? [];
  const pypTests = searchData?.tests?.filter((t: any) => t.paperType === "previous_year") ?? [];

  const namePart = user?.name?.trim();
  const initials = namePart
    ? namePart.split(/\s+/)[0].slice(0, 2).toUpperCase()
    : (user?.email?.[0] ?? "U").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container mx-auto px-4 lg:px-6 h-16 flex items-center gap-4">
        <Logo size="h-12" />

        {/* flex-1 + justify-center so the links sit centered in the remaining
            space between the logo and the right-side actions, instead of
            hugging the logo (there's no search form left to eat that space —
            see below). */}
        <nav className="hidden lg:flex flex-1 items-center justify-center gap-1">
          {NAV.map((item) => {
            const active = pathname === item.to || pathname.startsWith(item.to + "/");
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative px-3 py-2 text-sm font-medium rounded-md transition",
                  active
                    ? "text-primary after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:bg-linear-to-r after:from-primary after:to-accent-purple"
                    : "text-foreground/75 hover:text-foreground hover:bg-muted",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form ref={formRef} onSubmit={onSearch} className="hidden md:flex flex-1 max-w-md ml-auto relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
            placeholder="Search exams, mock tests…"
            className="pl-9 h-10 bg-muted/40 border-transparent focus-visible:bg-background"
          />
        </form>

        <div className="ml-auto md:ml-0 flex items-center gap-2">
          {user ? (
            <>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 hover:bg-muted transition">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline text-sm font-medium">
                      {user.name?.split(" ")[0] ?? "Aspirant"}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-sm font-medium">{user.name ?? "Aspirant"}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate({ to: "/dashboard" })}>
                    <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate({ to: "/dashboard/profile" })}>
                    <UserIcon className="mr-2 h-4 w-4" /> Profile
                  </DropdownMenuItem>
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
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => navigate({ to: "/auth", search: { mode: "login" } as never })}
              >
                Login
              </Button>
              <Button
                onClick={() => navigate({ to: "/auth", search: { mode: "signup" } as never })}
              >
                Sign Up
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mounted && dropdownRect && createPortal(
        <div
          style={{ position: "fixed", top: dropdownRect.top, left: dropdownRect.left, width: dropdownRect.width, zIndex: 9999 }}
          className="bg-background border border-border rounded-md shadow-lg max-h-96 overflow-y-auto text-sm"
        >
          {searchLoading ? (
            <p className="p-4 text-muted-foreground text-xs">Searching…</p>
          ) : !searchData || (
            (searchData.testSeries?.length ?? 0) === 0 &&
            mockTests.length === 0 &&
            pypTests.length === 0
          ) ? (
            <p className="p-4 text-muted-foreground text-xs">No results for "{query}".</p>
          ) : (
            <>
              {(searchData.testSeries?.length ?? 0) > 0 && (
                <div className="p-2 border-b border-border">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-2 py-1">Exams</div>
                  {searchData.testSeries!.map((r: any) => (
                    <button
                      key={r._id}
                      type="button"
                      onMouseDown={() => navigate({
                        to: "/exams/$id",
                        params: { id: r._id },
                        search: { name: r.name, description: r.description } as never,
                      })}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-muted/60 block"
                    >
                      <div className="font-medium truncate">{r.name}</div>
                      {r.description && <div className="text-xs text-muted-foreground truncate">{r.description}</div>}
                    </button>
                  ))}
                </div>
              )}
              {mockTests.length > 0 && (
                <div className="p-2 border-b border-border">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-2 py-1">Mock Tests</div>
                  {mockTests.map((r: any) => (
                    <button
                      key={r._id}
                      type="button"
                      onMouseDown={() => navigate({ to: "/test/$testId/instructions", params: { testId: r._id } })}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-muted/60 block"
                    >
                      <div className="font-medium truncate">{r.title ?? r.name}</div>
                    </button>
                  ))}
                </div>
              )}
              {pypTests.length > 0 && (
                <div className="p-2 border-b border-border">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-2 py-1">Previous Year Papers</div>
                  {pypTests.map((r: any) => (
                    <button
                      key={r._id}
                      type="button"
                      onMouseDown={() => navigate({ to: "/test/$testId/instructions", params: { testId: r._id } })}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-muted/60 block"
                    >
                      <div className="font-medium truncate">{r.title ?? r.name}</div>
                    </button>
                  ))}
                </div>
              )}
              <div className="p-2 border-t border-border">
                <button
                  type="button"
                  onMouseDown={() => navigate({ to: "/exams", search: { q: query } as never })}
                  className="text-xs text-primary hover:underline w-full text-left px-2"
                >
                  See all results for "{query}" →
                </button>
              </div>
            </>
          )}
        </div>,
        document.body
      )}

      {open && (
        <div className="lg:hidden border-t border-border bg-background">
          <div className="container mx-auto px-4 py-3 flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
            {!user && (
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate({ to: "/auth", search: { mode: "login" } as never })}
                >
                  Login
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => navigate({ to: "/auth", search: { mode: "signup" } as never })}
                >
                  Sign Up
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
