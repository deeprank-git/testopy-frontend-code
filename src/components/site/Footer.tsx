import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { unwrapItem, unwrapList } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import * as categoryService from "@/services/categoryService";
import { Logo } from "./Logo";
import { SupportEmail } from "./SupportEmail";

type FooterLink = {
  label: string;
  to: string;
  params?: Record<string, string>;
  hash?: string;
};

const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Practice",
    links: [
      { label: "Mock Tests", to: "/dashboard/mock-tests" },
      { label: "Previous Year Papers", to: "/dashboard/previous-year-papers" },
      { label: "Typing Tests", to: "/typing-test" },
      { label: "Study Material", to: "/study-material" },
    ],
  },
  {
    title: "Stay informed",
    links: [
      { label: "Current Affairs", to: "/current-affairs" },
      { label: "Exam Alerts", to: "/exam-info" },
      { label: "All Exams", to: "/exams" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", to: "/about-us" },
      { label: "Contact", to: "/contact-us" },
      { label: "Privacy Policy", to: "/pages/$slug", params: { slug: "privacy-policy" } },
      { label: "Terms & Conditions", to: "/pages/$slug", params: { slug: "terms-and-conditions" } },
    ],
  },
];

// Social icons show only for the links saved in admin Settings.
const SOCIALS: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin },
  { key: "twitter", label: "Twitter", icon: Twitter },
  { key: "youtube", label: "YouTube", icon: Youtube },
];

const linkCls =
  "group inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground";

export function Footer() {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  const links = unwrapItem<{ socialLinks?: Record<string, string> }>(data)?.socialLinks ?? {};
  const socials = SOCIALS.map((s) => ({ ...s, href: links[s.key]?.trim() })).filter((s) => s.href);

  // Shares the cache entry with the homepage; the exams page reads the hash
  // (#<category-slug>) to open that category.
  const { data: catRes } = useQuery({
    queryKey: ["home-categories"],
    queryFn: () => categoryService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });
  const categories = [
    ...unwrapList<{ _id: string; name: string; slug?: string; order?: number }>(catRes),
  ]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 8);

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-border bg-card">
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-40 mask-fade-b" />
      <div className="relative container mx-auto px-4 pb-8 pt-16 lg:px-6">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <Logo size="h-10" boxClassName="justify-start" />
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
              Testopy helps government job aspirants prepare smarter - free mock tests, previous
              year papers, daily current affairs, study material and typing practice, all in one
              place.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0 text-sm">
                <div className="text-xs text-muted-foreground">Questions or feedback?</div>
                <SupportEmail className="font-medium text-foreground hover:text-primary" />
              </div>
            </div>
            {socials.length > 0 && (
              <div className="mt-5 flex items-center gap-2">
                {socials.map(({ key, label, icon: Icon, href }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid h-9 w-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition hover:border-primary/40 hover:text-primary"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {COLS.map((col) => (
              <div key={col.title}>
                <h4 className="eyebrow mb-4 text-foreground">{col.title}</h4>
                <ul className="space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to as never} params={l.params as never} className={linkCls}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h4 className="eyebrow mb-4 text-foreground">Exam categories</h4>
              <ul className="space-y-3">
                {categories.map((c) => (
                  <li key={c._id}>
                    <Link to="/exams" hash={c.slug || c.name} className={linkCls}>
                      {c.name.replace(/\s+exams?$/i, "")}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/exams"
                    className={`${linkCls} font-medium text-primary hover:text-primary`}
                  >
                    View all{" "}
                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Testopy. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link
              to="/pages/$slug"
              params={{ slug: "privacy-policy" }}
              className="hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              to="/pages/$slug"
              params={{ slug: "terms-and-conditions" }}
              className="hover:text-foreground"
            >
              Terms
            </Link>
            <Link to="/contact-us" className="hover:text-foreground">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
