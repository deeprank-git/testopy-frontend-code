import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  LifeBuoy,
  Loader2,
  Mail,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EASE, Reveal } from "@/components/brand/motion";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import { submitContactMessage } from "@/services/contactService";
import {
  CONTACT_MESSAGE_MAX,
  CONTACT_SUBJECTS,
  validateContact,
  type ContactErrors,
  type ContactForm,
} from "@/lib/contact";
import { withCanonical } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

type ApiError = { response?: { data?: { message?: string } }; message?: string };

export const Route = createFileRoute("/contact-us")({
  head: () =>
    withCanonical("/contact-us", {
      meta: [
        { title: "Contact Us - Testopy" },
        {
          name: "description",
          content: "Questions about Testopy? Send us a message and our team will get back to you.",
        },
        { property: "og:title", content: "Contact Testopy" },
        {
          property: "og:description",
          content: "Send us a message and our team will get back to you.",
        },
      ],
    }),
  component: ContactPage,
});

// Used only when Admin → Settings → Contact email is empty.
const FALLBACK_EMAIL = "support@testopy.com";
const EMPTY: ContactForm = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  website: "",
};
const FIELD_ORDER = ["name", "email", "phone", "subject", "message"] as const;
type FieldKey = (typeof FIELD_ORDER)[number];

function ContactPage() {
  const { data: settingsRes, isError: settingsError } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  // The address is admin-configured and the settings may already be cached in
  // the browser but not on the server, so it renders after mount: the server
  // and the first client render both show the placeholder (no hydration mismatch).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const contactEmail = !mounted
    ? undefined
    : !settingsRes && !settingsError
      ? undefined
      : unwrapItem<{ contactEmail?: string }>(settingsRes)?.contactEmail?.trim() || FALLBACK_EMAIL;

  return (
    <SiteShell>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-hero-radial">
        <div className="container mx-auto px-4 pt-6 pb-12 lg:px-6 lg:pb-16">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact Us" }]} />
          <Reveal className="mx-auto mt-10 max-w-2xl text-center lg:mt-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              We're here to help
            </p>
            <h1 className="type-display-lg mt-4 text-balance text-foreground">
              Let's make your <span className="text-gradient-primary">preparation easier.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
              Have a question, suggestion or need assistance? Tell us what you need. Our team is
              always happy to help.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="container mx-auto px-4 pb-16 lg:px-6 lg:pb-24">
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
          <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-1 md:gap-5">
            <InfoCard icon={Mail} title="Email Support" delay={0}>
              {contactEmail ? (
                <a
                  href={`mailto:${contactEmail}`}
                  className="block break-all text-[15px] font-semibold text-foreground transition-colors hover:text-primary"
                >
                  {contactEmail}
                </a>
              ) : (
                <span
                  aria-hidden
                  className="my-[3px] block h-[17px] w-44 animate-pulse rounded-md bg-muted"
                />
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                Get help with your account and preparation.
              </p>
            </InfoCard>
            <InfoCard icon={Clock} title="Response Time" delay={0.06}>
              <p className="text-[15px] font-semibold text-foreground">1–2 working days</p>
              <p className="mt-1 text-sm text-muted-foreground">
                We aim to respond to every message promptly.
              </p>
            </InfoCard>
            <InfoCard icon={LifeBuoy} title="Student Support" delay={0.12}>
              <p className="text-[15px] font-semibold text-foreground">We're here to help.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Questions about mock tests, incorrect questions or technical issues.
              </p>
            </InfoCard>
          </div>

          <Reveal delay={0.08}>
            <ContactFormCard />
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="border-t border-border/70 bg-card/40">
        <div className="container mx-auto px-4 py-16 lg:px-6 lg:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <h2 className="type-display-md text-center text-foreground">
              Questions? We have answers.
            </h2>
            <Faq />
          </Reveal>
        </div>
      </section>
    </SiteShell>
  );
}

/* ───────────────────────── Info cards ───────────────────────── */

function InfoCard({
  icon: Icon,
  title,
  delay,
  children,
}: {
  icon: LucideIcon;
  title: string;
  delay: number;
  children: ReactNode;
}) {
  return (
    <Reveal delay={delay} className="h-full">
      <div className="group flex h-full gap-4 rounded-[22px] border border-border bg-card p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-elevate motion-reduce:transform-none sm:flex-col md:flex-row lg:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/[0.08] text-primary ring-1 ring-inset ring-primary/10 transition-colors duration-300 group-hover:bg-primary/[0.13]">
          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {title}
          </h2>
          <div className="mt-1.5">{children}</div>
        </div>
      </div>
    </Reveal>
  );
}

/* ───────────────────────── Form ───────────────────────── */

function ContactFormCard() {
  const reduce = useReducedMotion();
  const [form, setForm] = useState<ContactForm>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  // Blocks a second submit fired before React re-renders the disabled button.
  const inFlight = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const mut = useMutation({
    mutationFn: (f: ContactForm) =>
      submitContactMessage({
        name: f.name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim() || undefined,
        subject: f.subject || undefined,
        message: f.message.trim(),
        website: f.website,
      }),
    onSuccess: (_res, f) => {
      setSentTo({ name: f.name.trim().split(/\s+/)[0], email: f.email.trim() });
      setForm(EMPTY);
      setTouched({});
      setErrors({});
    },
    onError: (err: ApiError) =>
      setServerError(
        err?.response?.data?.message ??
          (err?.response
            ? "We couldn't send your message. Please try again."
            : "You seem to be offline. Check your connection and try again."),
      ),
    onSettled: () => {
      inFlight.current = false;
    },
  });

  const update = (key: FieldKey, value: string) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setServerError(null);
    // Once a field has been left (or a submit attempted), re-check it as the user types.
    if (touched[key]) setErrors((prev) => ({ ...prev, [key]: validateContact(next)[key] }));
  };
  const blur = (key: FieldKey) => {
    setTouched((t) => ({ ...t, [key]: true }));
    setErrors((prev) => ({ ...prev, [key]: validateContact(form)[key] }));
  };

  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (inFlight.current || mut.isPending) return;
    const found = validateContact(form);
    setErrors(found);
    setTouched(Object.fromEntries(FIELD_ORDER.map((k) => [k, true])));
    const first = FIELD_ORDER.find((k) => found[k]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
      return;
    }
    inFlight.current = true;
    setServerError(null);
    mut.mutate(form);
  };

  const pending = mut.isPending;
  const remaining = CONTACT_MESSAGE_MAX - form.message.length;
  const swap = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.3, ease: EASE },
      };

  return (
    <div className="rounded-[22px] border border-border bg-card p-6 shadow-elevate sm:p-8 lg:p-10">
      <AnimatePresence mode="wait" initial={false}>
        {sentTo ? (
          <motion.div key="sent" {...swap} className="py-8 text-center sm:py-12" role="status">
            <motion.span
              initial={reduce ? false : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.1 }}
              className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-gradient text-white shadow-[0_12px_28px_-12px_rgb(112_71_245/0.7)]"
            >
              <Check className="h-7 w-7" strokeWidth={2.5} aria-hidden />
            </motion.span>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-foreground">
              Message sent{sentTo.name ? `, ${sentTo.name}` : ""}.
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
              Thanks for reaching out. We'll reply to{" "}
              <span className="font-medium text-foreground">{sentTo.email}</span> within 1–2 working
              days.
            </p>
            <Button
              variant="outline"
              className="mt-8 h-11 rounded-xl px-5"
              onClick={() => {
                setSentTo(null);
                mut.reset();
              }}
            >
              Send another message
            </Button>
          </motion.div>
        ) : (
          <motion.div key="form" {...swap}>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Send us a message</h2>
            <p className="mt-1.5 text-muted-foreground">
              Fill in the details and we'll get back to you.
            </p>

            <form
              ref={formRef}
              onSubmit={onSubmit}
              noValidate
              aria-busy={pending}
              className="mt-7 space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="contact-name" label="Full Name" required error={errors.name}>
                  <Input
                    id="contact-name"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    onBlur={() => blur("name")}
                    maxLength={100}
                    disabled={pending}
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "contact-name-error" : undefined}
                    className={FIELD}
                  />
                </Field>
                <Field id="contact-email" label="Email Address" required error={errors.email}>
                  <Input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    onBlur={() => blur("email")}
                    maxLength={200}
                    disabled={pending}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                    className={FIELD}
                  />
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="contact-phone" label="Phone Number" hint="Optional" error={errors.phone}>
                  <Input
                    id="contact-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    onBlur={() => blur("phone")}
                    maxLength={20}
                    disabled={pending}
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? "contact-phone-error" : undefined}
                    className={FIELD}
                  />
                </Field>
                <Field id="contact-subject" label="Subject" error={errors.subject}>
                  <Select
                    value={form.subject || undefined}
                    onValueChange={(v) => update("subject", v)}
                    disabled={pending}
                  >
                    <SelectTrigger
                      id="contact-subject"
                      aria-invalid={!!errors.subject}
                      className={FIELD}
                    >
                      <SelectValue placeholder="Choose a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTACT_SUBJECTS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <Field
                id="contact-message"
                label="Message"
                required
                error={errors.message}
                aside={
                  remaining < 500 ? (
                    <span className={cn("tabular-nums", remaining < 0 && "text-destructive")}>
                      {remaining.toLocaleString("en-IN")} left
                    </span>
                  ) : undefined
                }
              >
                <Textarea
                  id="contact-message"
                  rows={6}
                  placeholder="Tell us how we can help. For a test or question, include its name."
                  value={form.message}
                  onChange={(e) => update("message", e.target.value)}
                  onBlur={() => blur("message")}
                  maxLength={CONTACT_MESSAGE_MAX}
                  disabled={pending}
                  aria-invalid={!!errors.message}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  className="min-h-36 resize-y rounded-xl px-4 py-3 text-[15px] leading-relaxed"
                />
              </Field>

              {/* Honeypot for bots: hidden from people and screen readers. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              />

              <AnimatePresence initial={false}>
                {serverError && (
                  <motion.div
                    role="alert"
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/[0.06] px-4 py-3 text-sm text-destructive">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      <span>{serverError}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={pending}
                className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand-gradient text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(112_71_245/0.75)] transition-[filter,box-shadow,transform] duration-200 hover:shadow-[0_14px_30px_-12px_rgb(112_71_245/0.85)] hover:brightness-[1.06] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-80 disabled:active:scale-100"
              >
                {pending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Sending…
                  </>
                ) : (
                  <>
                    Send Message
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </>
                )}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Fields marked <span className="text-primary">*</span> are required.
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Taller fields than the global default: comfortable touch targets.
const FIELD = "h-11 rounded-xl px-4 text-[15px]";

function Field({
  id,
  label,
  required,
  hint,
  error,
  aside,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {required && (
            <span className="text-primary" aria-hidden>
              {" "}
              *
            </span>
          )}
          {hint && <span className="ml-1.5 font-normal text-muted-foreground">{hint}</span>}
        </Label>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-error`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="text-xs font-medium text-destructive"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── FAQ ───────────────────────── */

const LINK = "font-medium text-primary underline-offset-4 hover:underline";

const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: "How can I report an incorrect mock test question?",
    a: (
      <>
        While taking a test, select <b className="font-semibold text-foreground">Report Issue</b>{" "}
        above the question. After you submit, you can also use{" "}
        <b className="font-semibold text-foreground">Report Question</b> on any question in your
        result's solutions. Our team reviews every report. For anything else, send us a message with
        the subject "Incorrect Questions".
      </>
    ),
  },
  {
    q: "I cannot log in to my account. What should I do?",
    a: (
      <>
        On the{" "}
        <Link to="/auth" search={{ mode: "login" } as never} className={LINK}>
          login page
        </Link>
        , choose <b className="font-semibold text-foreground">Forgot Password?</b> and we'll email
        you a code to set a new password. Check your spam folder if it doesn't arrive. Still stuck?
        Send us a message from the email address you registered with, choosing "Account &amp; Login
        Issues".
      </>
    ),
  },
  {
    q: "Where can I find previous year question papers?",
    a: (
      <>
        Open{" "}
        <Link to="/exams" className={LINK}>
          Exams
        </Link>
        , choose your exam and switch to the{" "}
        <b className="font-semibold text-foreground">Previous Year Papers</b> tab. Each paper can be
        attempted like a timed mock test. Downloadable papers and notes are in{" "}
        <Link to="/study-material" className={LINK}>
          Study Material
        </Link>
        .
      </>
    ),
  },
  {
    q: "How can I get help with a technical issue?",
    a: (
      <>
        First, refresh the page and make sure you're using an up-to-date browser. If a test was
        interrupted, your progress is saved and you can resume it from the exam page. If the problem
        continues, send us a message with your device, browser and the test name, and we'll look
        into it.
      </>
    ),
  },
];

function Faq() {
  return (
    <Accordion
      type="single"
      collapsible
      className="mt-10 overflow-hidden rounded-[22px] border border-border bg-card shadow-card"
    >
      {FAQS.map(({ q, a }, i) => (
        <AccordionItem
          key={q}
          value={`faq-${i}`}
          className="border-b border-border/80 last:border-b-0"
        >
          <AccordionTrigger className="gap-4 px-5 py-5 text-[15px] font-semibold text-foreground transition-colors hover:text-primary hover:no-underline data-[state=open]:text-primary sm:px-7 [&>svg]:text-muted-foreground">
            {q}
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-6 text-[15px] leading-relaxed text-muted-foreground sm:px-7">
            {a}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
