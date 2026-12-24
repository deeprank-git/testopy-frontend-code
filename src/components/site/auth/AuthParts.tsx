import { forwardRef, useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Loader2, type LucideIcon } from "lucide-react";
import type { IconType } from "react-icons";
import {
  PiBooksDuotone,
  PiExamDuotone,
  PiFilePdfDuotone,
  PiNewspaperClippingDuotone,
} from "react-icons/pi";
import { cn } from "@/lib/utils";
import { avatarUrl, type Gender } from "@/lib/avatars";
import { Button } from "@/components/ui/button";
import { fillToken } from "@/lib/cms/template";
import type { authPanel } from "@/lib/cms/sections/auth";
import type { SectionContent } from "@/lib/cms/types";

// Building blocks shared by the login and sign-up forms on /auth: a labelled
// field with a leading icon, a password field with show/hide, the visual
// panel and the community strip. Purely presentational — no auth logic here.
// Their text is admin CMS "auth.panel" / "auth.forms", passed in as props.

type PanelContent = SectionContent<typeof authPanel>;

// ─── Fields ─────────────────────────────────────────────────────────────────

type FieldProps = Omit<ComponentPropsWithoutRef<"input">, "id"> & {
  label: string;
  icon: LucideIcon;
  /** Right-aligned element on the label row (e.g. "Forgot password?"). */
  aside?: ReactNode;
  /** Right-hand control inside the input (e.g. the show/hide toggle). */
  trailing?: ReactNode;
  id?: string;
};

export const AuthField = forwardRef<HTMLInputElement, FieldProps>(function AuthField(
  { label, icon: Icon, aside, trailing, id, className, ...input },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fieldId} className="text-[13px] font-medium text-[#11152e]">
          {label}
        </label>
        {aside}
      </div>
      <div className="group/field relative">
        <Icon
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9aa1b5] transition-colors duration-200 group-focus-within/field:text-primary"
        />
        <input
          ref={ref}
          id={fieldId}
          className={cn(
            "h-12 w-full rounded-xl border border-[#e9e7f2] bg-white pl-11 text-base text-[#11152e] sm:text-[15px] shadow-[0_1px_2px_rgb(17_21_46/0.04)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-[#a3a9ba] hover:border-[#d9d3f0] focus:border-primary/60 focus:ring-4 focus:ring-primary/10 disabled:opacity-60",
            trailing ? "pr-12" : "pr-4",
            className,
          )}
          {...input}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>
        )}
      </div>
    </div>
  );
});

export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [show, setShow] = useState(false);
  return (
    <AuthField
      {...props}
      type={show ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="grid h-9 w-9 place-items-center rounded-lg text-[#9aa1b5] transition-colors hover:bg-[#f0ecff] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      }
    />
  );
}

// ─── Gender ─────────────────────────────────────────────────────────────────

/**
 * Required Male / Female choice that sets the new account's starting avatar. A radio group under the hood, so it's keyboard- and
 * screen-reader-friendly; each option previews an avatar from its collection.
 */
// Sign-up asks only male/female; each starts with its signature avatar.
export type SignupGender = Exclude<Gender, "unspecified">;
const SIGNUP_GENDERS: { value: SignupGender; label: string; avatar: string }[] = [
  { value: "male", label: "Male", avatar: "m00" },
  { value: "female", label: "Female", avatar: "f00" },
];

export function GenderChoice({
  value,
  onChange,
}: {
  value: SignupGender | "";
  onChange: (g: SignupGender) => void;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-[13px] font-medium text-[#11152e]">
        Gender <span className="font-normal text-[#9aa1b5]">· sets your starting avatar</span>
      </legend>
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {SIGNUP_GENDERS.map((o) => {
          const active = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "flex h-12 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border bg-white px-2 text-[13px] font-medium transition-[border-color,background-color,box-shadow,color] duration-200 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/15",
                active
                  ? "border-primary/60 bg-[#f6f3ff] text-primary shadow-[0_6px_16px_-10px_rgb(113_60_245/0.8)]"
                  : "border-[#e9e7f2] text-[#4b5268] hover:border-[#d9d3f0]",
              )}
            >
              <input
                type="radio"
                name="gender"
                value={o.value}
                checked={active}
                onChange={() => onChange(o.value)}
                className="sr-only"
                required
              />
              <img
                src={avatarUrl(o.avatar)}
                alt=""
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 rounded-full bg-[#efe9ff]"
              />
              <span className="truncate">{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// ─── Community strip ────────────────────────────────────────────────────────

const AVATAR_TONES = [
  "from-[#c9b8ff] to-[#8b6cf6]",
  "from-[#b9d0ff] to-[#3975f5]",
  "from-[#f6c7e2] to-[#d45d9e]",
  "from-[#bfeedc] to-[#16a36a]",
];

/**
 * Decorative avatars (abstract, not photos of real people) beside an honest
 * line: the real student count once it is large enough to mean something,
 * otherwise the exams Testopy covers.
 */
export function AuthCommunity({
  students,
  content: c,
}: {
  students?: number;
  content: PanelContent;
}) {
  const showCount = typeof students === "number" && students >= 1000;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#efedf6] bg-[#fafaff] px-4 py-3">
      <div aria-hidden className="flex -space-x-2.5">
        {AVATAR_TONES.map((tone, i) => (
          <span
            key={tone}
            className={cn(
              "relative grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-linear-to-br ring-2 ring-white",
              tone,
            )}
            style={{ zIndex: AVATAR_TONES.length - i }}
          >
            {/* A simple head-and-shoulders silhouette. */}
            <span className="absolute left-1/2 top-[22%] h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white/85" />
            <span className="absolute -bottom-1.5 left-1/2 h-4 w-5 -translate-x-1/2 rounded-full bg-white/85" />
          </span>
        ))}
      </div>
      <p className="text-[13px] leading-snug text-[#727b91]">
        {showCount ? (
          <>
            <span className="font-semibold text-[#11152e]">
              {fillToken(c.communityCount, "count", students!.toLocaleString("en-IN"))}
            </span>{" "}
            {c.communityCountAfter}
          </>
        ) : (
          <>
            {c.communityBefore}{" "}
            <span className="font-medium text-[#11152e]">{c.communityHighlight}</span>{" "}
            {c.communityAfter}
          </>
        )}
      </p>
    </div>
  );
}

// ─── Visual panel ───────────────────────────────────────────────────────────

// Feature bar icons, by slot (their labels are the CMS "features" list).
const FEATURE_ICONS: IconType[] = [
  PiExamDuotone,
  PiFilePdfDuotone,
  PiBooksDuotone,
  PiNewspaperClippingDuotone,
];

/** OMR-style answer sheet: a row of four bubbles, one filled. */
function OmrRow({ filled }: { filled: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="h-1.5 w-4 rounded-full bg-[#e4def7]" />
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "h-3 w-3 rounded-full border",
            i === filled ? "border-primary bg-primary" : "border-[#d8d1f2] bg-white",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Right-hand side: lavender light, slowly drifting shapes, the illustration
 * with floating exam papers, the headline, and a glass feature bar. All
 * decoration is aria-hidden; motion stops for reduced-motion users.
 */
export function AuthVisual({ content: c }: { content: PanelContent }) {
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden rounded-[26px] bg-linear-to-br from-[#f6f3ff] via-[#f0ecff] to-[#e8deff] p-7 lg:p-10">
      {/* Abstract flowing shapes. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="auth-drift absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle_at_center,rgb(113_60_245/0.28),transparent_65%)] blur-2xl" />
        <div className="auth-drift-reverse absolute -bottom-32 -left-20 h-[24rem] w-[24rem] rounded-full bg-[radial-gradient(circle_at_center,rgb(57_117_245/0.2),transparent_65%)] blur-2xl" />
        <svg
          className="absolute inset-x-0 bottom-24 h-56 w-full text-white/70"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 120 C 120 60, 220 180, 340 110 S 520 40, 600 90"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M0 150 C 140 100, 240 200, 360 140 S 520 80, 600 120"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
        </svg>
        <div className="absolute inset-0 bg-[radial-gradient(rgb(113_60_245/0.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
      </div>

      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/80">
          {c.eyebrow}
        </p>
        <h2 className="mt-3 text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] text-[#11152e] lg:text-[2.6rem]">
          {c.titleLine1}
          <br />
          <span className="bg-linear-to-r from-[#713cf5] to-[#3975f5] bg-clip-text text-transparent">
            {c.titleLine2}
          </span>
        </h2>
        <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#727b91]">{c.subtitle}</p>
      </div>

      {/* Illustration with floating exam papers. */}
      <div
        aria-hidden
        className="relative mx-auto my-6 hidden min-h-[300px] w-full max-w-[460px] flex-1 items-center justify-center sm:flex"
      >
        <div className="absolute bottom-[6%] left-1/2 h-8 w-[62%] -translate-x-1/2 rounded-[50%] bg-[#5b3bd6]/20 blur-xl" />
        <img
          src="/images/auth/books-cap.webp"
          alt=""
          width={448}
          height={521}
          decoding="async"
          className="animate-float-slow relative z-10 h-[clamp(11rem,26vh,16rem)] w-auto drop-shadow-[0_24px_30px_rgb(76_45_180/0.25)]"
        />

        {/* Answer sheet */}
        <div className="animate-float-slower absolute left-0 top-[8%] z-0 w-36 -rotate-6 rounded-2xl border border-white/70 bg-white/85 p-3.5 shadow-[0_18px_40px_-18px_rgb(76_45_180/0.45)] backdrop-blur-md">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="h-1.5 w-14 rounded-full bg-[#e4def7]" />
          </div>
          <div className="space-y-1.5">
            <OmrRow filled={1} />
            <OmrRow filled={3} />
            <OmrRow filled={0} />
            <OmrRow filled={2} />
          </div>
        </div>

        {/* Question card */}
        <div className="animate-float-slow absolute right-0 top-[2%] w-40 rotate-[5deg] rounded-2xl border border-white/70 bg-white/85 p-3.5 shadow-[0_18px_40px_-18px_rgb(76_45_180/0.45)] backdrop-blur-md [animation-delay:-2s]">
          <span className="block h-1.5 w-24 rounded-full bg-[#dcd4f8]" />
          <span className="mt-1.5 block h-1.5 w-16 rounded-full bg-[#ebe6fb]" />
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {["A", "B", "C", "D"].map((o) => (
              <span
                key={o}
                className={cn(
                  "grid h-6 place-items-center rounded-md text-[10px] font-semibold",
                  o === "B" ? "bg-primary text-white" : "bg-[#f3f0fd] text-[#8b84a8]",
                )}
              >
                {o}
              </span>
            ))}
          </div>
        </div>

        {/* Paper sheet */}
        <div className="animate-float-slower absolute bottom-[14%] right-[4%] z-20 w-28 -rotate-[8deg] rounded-xl border border-white/70 bg-white/90 p-3 shadow-[0_18px_40px_-18px_rgb(76_45_180/0.45)] backdrop-blur-md [animation-delay:-4s]">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#f0ecff] text-primary">
            <PiFilePdfDuotone className="h-4 w-4" />
          </span>
          <span className="mt-2 block h-1.5 w-16 rounded-full bg-[#dcd4f8]" />
          <span className="mt-1 block h-1.5 w-12 rounded-full bg-[#ebe6fb]" />
        </div>
      </div>

      {/* Glass feature bar */}
      <ul className="relative mt-6 grid grid-cols-2 sm:mt-0 gap-y-3 rounded-2xl border border-white/80 bg-white/55 px-3 py-3.5 shadow-[0_12px_32px_-18px_rgb(76_45_180/0.4)] backdrop-blur-xl sm:grid-cols-4 sm:divide-x sm:divide-[#e3ddf5] sm:gap-y-0">
        {c.features.map(({ slot, label }) => {
          const Icon = FEATURE_ICONS[slot];
          return (
            <li key={slot} className="flex items-center justify-center gap-2 px-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-primary shadow-[0_2px_6px_-2px_rgb(76_45_180/0.25)]">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="text-[13px] font-medium leading-tight text-[#11152e]">{label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ─── Form chrome ────────────────────────────────────────────────────────────

/** Headline + supporting line above each form. */
export function FormHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header>
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-[#11152e] sm:text-[2rem]">
        {title}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#727b91]">{subtitle}</p>
    </header>
  );
}

export function SubmitButton({
  busy,
  busyLabel,
  children,
}: {
  busy: boolean;
  busyLabel: string;
  children: string;
}) {
  return (
    <Button
      type="submit"
      disabled={busy}
      aria-busy={busy}
      className="group h-auto min-h-12 w-full whitespace-normal rounded-xl bg-linear-to-r from-[#713cf5] to-[#6a42f0] text-[15px] font-semibold shadow-[0_10px_24px_-12px_rgb(113_60_245/0.9)] hover:from-[#6532ea] hover:to-[#5f37e6]"
    >
      {busy ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> {busyLabel}
        </>
      ) : (
        <>
          {children}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </>
      )}
    </Button>
  );
}

/** "Don't have an account? Sign Up" under a form: switches /auth's mode. */
export function SwitchMode({
  to,
  prompt,
  label,
}: {
  to: "login" | "signup";
  prompt: string;
  label: string;
}) {
  return (
    <p className="mt-6 text-center text-sm text-[#727b91]">
      {prompt}{" "}
      <Link
        to="/auth"
        search={((prev: Record<string, unknown>) => ({ ...prev, mode: to })) as never}
        className="font-semibold text-primary underline-offset-4 hover:underline"
      >
        {label}
      </Link>
    </p>
  );
}
