import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { CheckCircle2, Clock, Mail, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import { submitContactMessage } from "@/services/contactService";
import {
  CONTACT_MESSAGE_MAX,
  validateContact,
  type ContactErrors,
  type ContactForm,
} from "@/lib/contact";
import { withCanonical } from "@/lib/page-meta";

type ApiError = { response?: { data?: { message?: string } } };

export const Route = createFileRoute("/contact-us")({
  head: () =>
    withCanonical("/contact-us", {
      meta: [
        { title: "Contact Us — Testopy" },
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

const EMPTY: ContactForm = { name: "", email: "", phone: "", message: "", website: "" };

function ContactPage() {
  const [form, setForm] = useState<ContactForm>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sent, setSent] = useState(false);

  const { data: settingsRes } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  const contactEmail = unwrapItem<{ contactEmail?: string }>(settingsRes)?.contactEmail?.trim();

  const mut = useMutation({
    mutationFn: () =>
      submitContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        message: form.message.trim(),
        website: form.website,
      }),
    onSuccess: () => {
      setSent(true);
      setForm(EMPTY);
    },
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.message ?? "Could not send your message. Please try again."),
  });

  const set = (key: keyof ContactForm) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const found = validateContact(form);
    setErrors(found);
    if (Object.keys(found).length === 0) mut.mutate();
  };

  return (
    <SiteShell>
      <section className="bg-hero-radial">
        <div className="container mx-auto px-4 lg:px-6 pt-6 pb-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact Us" }]} />
          <div className="mt-6 max-w-2xl">
            <span className="inline-flex items-center text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full uppercase tracking-wider">
              Contact Us
            </span>
            <h1 className="mt-4 text-4xl md:text-5xl font-display font-extrabold leading-[1.05]">
              We'd love to <span className="text-primary">hear from you</span>
            </h1>
            <p className="mt-4 text-muted-foreground">
              Questions about a test, your account or anything else? Send us a message and our team
              will get back to you.
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 lg:px-6 py-10 grid lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          {contactEmail && (
            <Card className="p-5 flex gap-4">
              <span className="h-11 w-11 shrink-0 grid place-items-center rounded-full bg-primary/10 text-primary">
                <Mail className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-semibold">Email us</h3>
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-sm text-primary hover:underline break-all"
                >
                  {contactEmail}
                </a>
              </div>
            </Card>
          )}
          <Card className="p-5 flex gap-4">
            <span className="h-11 w-11 shrink-0 grid place-items-center rounded-full bg-primary/10 text-primary">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold">Response time</h3>
              <p className="text-sm text-muted-foreground">
                We usually reply within 1–2 working days.
              </p>
            </div>
          </Card>
          <Card className="p-5 flex gap-4">
            <span className="h-11 w-11 shrink-0 grid place-items-center rounded-full bg-primary/10 text-primary">
              <MessageSquare className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold">Found a wrong question?</h3>
              <p className="text-sm text-muted-foreground">
                Use the report option inside the test so we can fix it faster.
              </p>
            </div>
          </Card>
        </div>

        <Card className="p-6 sm:p-8 lg:col-span-2">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
              <h2 className="mt-4 text-2xl font-display font-bold">Message sent</h2>
              <p className="mt-2 text-muted-foreground">
                Thanks for reaching out. We'll get back to you by email soon.
              </p>
              <Button className="mt-6" variant="outline" onClick={() => setSent(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <h2 className="text-xl font-display font-bold">Send us a message</h2>
              <div className="grid sm:grid-cols-2 gap-5">
                <Field id="contact-name" label="Name" required error={errors.name}>
                  <Input
                    id="contact-name"
                    autoComplete="name"
                    value={form.name}
                    onChange={set("name")}
                    maxLength={100}
                    aria-invalid={!!errors.name}
                  />
                </Field>
                <Field id="contact-email" label="Email" required error={errors.email}>
                  <Input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={set("email")}
                    aria-invalid={!!errors.email}
                  />
                </Field>
              </div>
              <Field id="contact-phone" label="Phone" hint="(optional)" error={errors.phone}>
                <Input
                  id="contact-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  maxLength={20}
                  aria-invalid={!!errors.phone}
                />
              </Field>
              <Field id="contact-message" label="Message" required error={errors.message}>
                <Textarea
                  id="contact-message"
                  rows={6}
                  value={form.message}
                  onChange={set("message")}
                  maxLength={CONTACT_MESSAGE_MAX}
                  aria-invalid={!!errors.message}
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
                onChange={set("website")}
              />
              <Button type="submit" size="lg" disabled={mut.isPending}>
                {mut.isPending ? (
                  "Sending…"
                ) : (
                  <>
                    Send Message <Send className="ml-1 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          )}
        </Card>
      </section>
    </SiteShell>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
        {hint && <span className="font-normal text-muted-foreground"> {hint}</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
