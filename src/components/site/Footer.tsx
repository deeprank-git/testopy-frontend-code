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
import { useSiteContent } from "@/lib/cms/query";
import { layoutFooter } from "@/lib/cms/sections/layout";
import { fillToken } from "@/lib/cms/template";
import type { SectionContent } from "@/lib/cms/types";

type FooterLink = {
  to: string;
  params?: Record<string, string>;
};

// Each column's pages, by slot. Their labels (and the headings) are the admin
// CMS "layout.footer" lists (fixed lists: label i is link i).
const PRACTICE: FooterLink[] = [
  { to: "/dashboard/mock-tests" },
  { to: "/dashboard/previous-year-papers" },
  { to: "/typing-test" },
  { to: "/study-material" },
];
const INFORMED: FooterLink[] = [{ to: "/current-affairs" }, { to: "/exam-info" }, { to: "/exams" }];
const COMPANY: FooterLink[] = [
  { to: "/about-us" },
  { to: "/contact-us" },
  { to: "/pages/$slug", params: { slug: "privacy-policy" } },
  { to: "/pages/$slug", params: { slug: "terms-and-conditions" } },
];
const BOTTOM: FooterLink[] = [
  { to: "/pages/$slug", params: { slug: "privacy-policy" } },
  { to: "/pages/$slug", params: { slug: "terms-and-conditions" } },
  { to: "/contact-us" },
];

type FooterContent = SectionContent<typeof layoutFooter>;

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
  return <FooterView content={useSiteContent(layoutFooter)} />;
}

export function FooterView({ content: c }: { content: FooterContent }) {
  const cols = [
    { title: c.practiceTitle, links: c.practiceLinks, targets: PRACTICE },
    { title: c.informedTitle, links: c.informedLinks, targets: INFORMED },
    { title: c.companyTitle, links: c.companyLinks, targets: COMPANY },
  ];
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
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <Logo size="h-10" boxClassName="justify-start" />
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{c.blurb}</p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0 text-sm">
                <div className="text-xs text-muted-foreground">{c.contactHeading}</div>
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
            {cols.map((col, i) => (
              <div key={i}>
                <h4 className="eyebrow mb-4 text-foreground">{col.title}</h4>
                <ul className="space-y-3">
                  {col.links.map(({ slot, label }) => {
                    const l = col.targets[slot];
                    return (
                      <li key={slot}>
                        <Link to={l.to as never} params={l.params as never} className={linkCls}>
                          {label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <div>
              <h4 className="eyebrow mb-4 text-foreground">{c.categoriesTitle}</h4>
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
                    {c.categoriesViewAll}{" "}
                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>{fillToken(c.copyright, "year", String(new Date().getFullYear()))}</p>
          <div className="flex items-center gap-5">
            {c.bottomLinks.map(({ slot, label }) => {
              const l = BOTTOM[slot];
              return (
                <Link
                  key={slot}
                  to={l.to as never}
                  params={l.params as never}
                  className="hover:text-foreground"
                >
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
