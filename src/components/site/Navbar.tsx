import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  FileText,
  Home,
  Info,
  Keyboard,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Search,
  User as UserIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { CommandSearch, useSearchHotkey } from "./CommandSearch";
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
import { UserAvatar } from "@/components/brand/UserAvatar";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/cms/query";
import { layoutNavbar } from "@/lib/cms/sections/layout";
import type { SectionContent } from "@/lib/cms/types";

type NavTo =
  | "/"
  | "/exams"
  | "/current-affairs"
  | "/study-material"
  | "/typing-test"
  | "/about-us"
  | "/contact-us";

// Each menu entry's page and icon, by slot. Their labels and hints are the
// admin CMS "layout.navbar" entries (a fixed list: entry i is NAV_LINKS[i]).
const NAV_LINKS: { to: NavTo; icon: LucideIcon }[] = [
  { to: "/", icon: Home },
  { to: "/exams", icon: Layers },
  { to: "/current-affairs", icon: Newspaper },
  { to: "/study-material", icon: FileText },
  { to: "/typing-test", icon: Keyboard },
  { to: "/about-us", icon: Info },
  { to: "/contact-us", icon: Mail },
];

function isActive(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/");
}

export function Navbar() {
  return <NavbarView content={useSiteContent(layoutNavbar)} />;
}

export function NavbarView({ content: c }: { content: SectionContent<typeof layoutNavbar> }) {
  // Visible entries only, each paired with its page and icon by slot.
  const nav = c.entries.map((e) => ({ ...NAV_LINKS[e.slot], label: e.label, hint: e.hint }));
  const { user } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isMac, setIsMac] = useState(true);
  useSearchHotkey(setSearchOpen);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation and lock body scroll while it's open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300",
          scrolled || open
            ? "border-b border-border/70 bg-background/80 shadow-[0_8px_30px_-18px_rgb(16_18_26/0.25)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/70"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <div className="container mx-auto flex h-16 items-center gap-3 px-4 max-[359px]:gap-2 lg:h-[72px] lg:px-6">
          <Logo size="h-9 lg:h-10" boxClassName="shrink-0" />

          <nav aria-label="Main" className="hidden min-w-0 flex-1 justify-center xl:flex">
            <div className="flex shrink-0 flex-nowrap items-center gap-0.5 rounded-full border border-border/70 bg-card/70 p-1 shadow-card backdrop-blur">
              {nav.map((item) => {
                const active = isActive(pathname, item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-medium leading-5 transition-colors duration-200",
                      active
                        ? "text-primary-foreground"
                        : "text-foreground/70 hover:bg-primary/[0.07] hover:text-primary",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={reduce ? undefined : "nav-pill"}
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-brand-gradient shadow-[0_6px_16px_-6px_rgb(56_103_245/0.7)]"
                      />
                    )}
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 max-[359px]:gap-0 xl:ml-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={c.searchLabel}
              className="group hidden h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card/70 pl-3.5 pr-2 text-sm text-muted-foreground shadow-card backdrop-blur transition hover:border-primary/40 hover:text-foreground md:flex"
            >
              <Search className="h-4 w-4" />
              <span className="pr-6">{c.searchLabel}</span>
              <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                {isMac ? "⌘K" : "Ctrl K"}
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full md:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label={c.searchLabel}
            >
              <Search className="h-5 w-5" />
            </Button>

            {user ? (
              <>
                <NotificationBell />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 transition hover:bg-muted sm:pr-3">
                      <UserAvatar user={user} className="h-8 w-8" eager />
                      <span className="hidden max-w-[8rem] truncate text-sm font-medium sm:inline">
                        {user.name?.split(" ")[0] ?? "Aspirant"}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl">
                    <DropdownMenuLabel className="flex items-center gap-3 font-normal">
                      <UserAvatar user={user} className="h-10 w-10" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {user.name || "Aspirant"}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => navigate({ to: "/dashboard" })}>
                      <LayoutDashboard className="mr-2 h-4 w-4" /> {c.dashboardLabel}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate({ to: "/dashboard/profile" })}>
                      <UserIcon className="mr-2 h-4 w-4" /> {c.profileLabel}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        authService.logout();
                        navigate({ to: "/" });
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4" /> {c.signOutLabel}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="hidden items-center gap-1.5 whitespace-nowrap sm:flex">
                <Button
                  variant="ghost"
                  className="rounded-full px-4"
                  onClick={() => navigate({ to: "/auth", search: { mode: "login" } as never })}
                >
                  {c.loginLabel}
                </Button>
                <Button
                  className="group rounded-full px-4"
                  onClick={() => navigate({ to: "/auth", search: { mode: "signup" } as never })}
                >
                  {c.signupLabel}
                  <ArrowRight className="ml-0.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="rounded-full xl:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile / tablet menu */}
        <AnimatePresence>
          {open && (
            <motion.div
              key="mobile-nav"
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-background xl:hidden"
            >
              <div className="container mx-auto flex flex-col gap-1.5 px-4 py-4">
                {nav.map(({ to, label, icon: Icon, hint }) => {
                  const active = isActive(pathname, to);
                  return (
                    <Link
                      key={to}
                      to={to}
                      className={cn(
                        "flex items-center gap-4 rounded-2xl border p-3.5 transition",
                        active
                          ? "border-primary/30 bg-primary-soft"
                          : "border-transparent hover:bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-11 w-11 place-items-center rounded-xl",
                          active ? "bg-brand-gradient text-white" : "bg-muted text-foreground/70",
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-display text-base font-semibold">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  );
                })}
                {user && (
                  <Link
                    to="/dashboard/profile"
                    className="mt-3 flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition hover:border-primary/30"
                  >
                    <UserAvatar user={user} className="h-11 w-11" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-base font-semibold">
                        {user.name || "Aspirant"}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {c.profileSettingsLabel}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )}
                {!user && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      className="h-12 rounded-xl"
                      onClick={() => navigate({ to: "/auth", search: { mode: "login" } as never })}
                    >
                      {c.loginLabel}
                    </Button>
                    <Button
                      className="h-12 rounded-xl bg-brand-gradient text-white"
                      onClick={() => navigate({ to: "/auth", search: { mode: "signup" } as never })}
                    >
                      {c.signupLabel}
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
