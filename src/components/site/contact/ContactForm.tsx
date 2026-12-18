import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import { AlertCircle, ArrowRight, Check, Loader2 } from "lucide-react";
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
import { EASE } from "@/components/brand/motion";
import { submitContactMessage } from "@/services/contactService";
import {
  CONTACT_MESSAGE_MAX,
  validateContact,
  type ContactErrors,
  type ContactForm as ContactFormValues,
} from "@/lib/contact";
import { useSiteContent } from "@/lib/cms/query";
import { contactForm } from "@/lib/cms/sections/contact";
import { splitToken } from "@/lib/cms/template";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";

// The Contact Us message form. Labels, placeholders, the subject list and the
// thank-you text are admin CMS "contact.form"; validation and error messages
// stay in code (lib/contact.ts).

type ApiError = { response?: { data?: { message?: string } }; message?: string };

const EMPTY: ContactFormValues = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  website: "",
};
const FIELD_ORDER = ["name", "email", "phone", "subject", "message"] as const;
type FieldKey = (typeof FIELD_ORDER)[number];

export function ContactForm() {
  return <ContactFormView content={useSiteContent(contactForm)} />;
}

export function ContactFormView({ content: c }: { content: SectionContent<typeof contactForm> }) {
  const subjects = c.subjects.map((s) => s.label.trim()).filter(Boolean);
  const reduce = useReducedMotion();
  const [form, setForm] = useState<ContactFormValues>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  // Blocks a second submit fired before React re-renders the disabled button.
  const inFlight = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const mut = useMutation({
    mutationFn: (f: ContactFormValues) =>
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
    if (touched[key])
      setErrors((prev) => ({ ...prev, [key]: validateContact(next, subjects)[key] }));
  };
  const blur = (key: FieldKey) => {
    setTouched((t) => ({ ...t, [key]: true }));
    setErrors((prev) => ({ ...prev, [key]: validateContact(form, subjects)[key] }));
  };

  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (inFlight.current || mut.isPending) return;
    const found = validateContact(form, subjects);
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
  // "… We'll reply to {email} …": the address is shown in bold.
  const successText = splitToken(c.successText, "email");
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
              {c.successTitle}
              {sentTo.name ? `, ${sentTo.name}` : ""}.
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-muted-foreground">
              {successText ? (
                <>
                  {successText[0]}
                  <span className="font-medium text-foreground">{sentTo.email}</span>
                  {successText[1]}
                </>
              ) : (
                c.successText
              )}
            </p>
            <Button
              variant="outline"
              className="mt-8 h-11 rounded-xl px-5"
              onClick={() => {
                setSentTo(null);
                mut.reset();
              }}
            >
              {c.sendAnother}
            </Button>
          </motion.div>
        ) : (
          <motion.div key="form" {...swap}>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{c.heading}</h2>
            <p className="mt-1.5 text-muted-foreground">{c.intro}</p>

            <form
              ref={formRef}
              onSubmit={onSubmit}
              noValidate
              aria-busy={pending}
              className="mt-7 space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="contact-name" label={c.nameLabel} required error={errors.name}>
                  <Input
                    id="contact-name"
                    autoComplete="name"
                    placeholder={c.namePlaceholder}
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
                <Field id="contact-email" label={c.emailLabel} required error={errors.email}>
                  <Input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder={c.emailPlaceholder}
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
                <Field
                  id="contact-phone"
                  label={c.phoneLabel}
                  hint={c.phoneHint}
                  error={errors.phone}
                >
                  <Input
                    id="contact-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder={c.phonePlaceholder}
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
                <Field id="contact-subject" label={c.subjectLabel} error={errors.subject}>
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
                      <SelectValue placeholder={c.subjectPlaceholder} />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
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
                label={c.messageLabel}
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
                  placeholder={c.messagePlaceholder}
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
                    {c.sending}
                  </>
                ) : (
                  <>
                    {c.submit}
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </>
                )}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                {c.requiredBefore} <span className="text-primary">*</span> {c.requiredAfter}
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
