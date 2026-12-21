import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Loader2, MailCheck, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import * as authService from "@/services/authService";
import type { SignupOtpSession } from "@/services/authService";
import { cn } from "@/lib/utils";
import { authErrorMessage } from "@/lib/auth-errors";
import { useSiteContent } from "@/lib/cms/query";
import { authForms } from "@/lib/cms/sections/auth";
import type { SectionContent } from "@/lib/cms/types";

const LENGTH = 6;

type ApiError = {
  response?: {
    status?: number;
    data?: { message?: string; code?: string; retryAfter?: number; attemptsLeft?: number };
  };
};
const errorOf = (err: unknown) => (err as ApiError)?.response?.data ?? {};

/** Seconds left until `at` (ms timestamp), ticking every second. */
function useSecondsLeft(at: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [at]);
  return Math.max(0, Math.ceil((at - now) / 1000));
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Step 2 of sign-up: the six-box code entry for the email just verified.
 * Typing moves forward, Backspace moves back, a pasted (or autofilled) code
 * fills every box and submits. All checking happens on the server. Its
 * headings and helper lines are admin CMS "auth.forms" (otp*).
 */
export function EmailOtpStep({
  session,
  onSessionChange,
  onVerified,
  onChangeEmail,
}: {
  session: SignupOtpSession;
  /** A resend issues a new code and verification id. */
  onSessionChange: (s: SignupOtpSession) => void;
  onVerified: (response: unknown) => void;
  /** Back to the form; `expired` when the server no longer knows this sign-up. */
  onChangeEmail: (expired?: boolean) => void;
}) {
  const t = useSiteContent(authForms);
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [shake, setShake] = useState(0);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Timers restart whenever a new code arrives.
  const [sentAt, setSentAt] = useState(() => Date.now());
  useEffect(() => setSentAt(Date.now()), [session.verificationId]);
  const [resendAt, setResendAt] = useState(() => Date.now() + session.resendIn * 1000);
  const resendLeft = useSecondsLeft(resendAt);
  const expiresLeft = useSecondsLeft(sentAt + session.expiresIn * 1000);
  const expired = expiresLeft === 0;

  // The form was taller: bring the heading back into view (phones), and be
  // ready to type without scrolling it away again.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const top = rootRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    inputs.current[0]?.focus({ preventScroll: true });
  }, [session.verificationId]);

  const code = digits.join("");
  const complete = code.length === LENGTH && !digits.includes("");

  const focus = (i: number) => {
    const el = inputs.current[Math.max(0, Math.min(LENGTH - 1, i))];
    el?.focus();
    el?.select();
  };

  const verify = async (value = code) => {
    if (value.length !== LENGTH || verifying || locked) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await authService.verifySignupOtp({
        email: session.email,
        otp: value,
        verificationId: session.verificationId,
      });
      onVerified(res);
    } catch (err) {
      const { message, code: reason } = errorOf(err);
      if (reason === "SESSION_EXPIRED") {
        toast.error(message ?? "This sign-up has expired. Please fill in the form again.");
        onChangeEmail(true);
        return;
      }
      if (reason === "EMAIL_REGISTERED") {
        toast.error(message ?? "This email is already registered. Please log in.");
        onChangeEmail(true);
        return;
      }
      if (reason === "OTP_LOCKED" || reason === "OTP_EXPIRED" || reason === "OTP_USED")
        setLocked(true);
      setError(authErrorMessage(err, "We couldn't verify that code. Please try again."));
      setShake((n) => n + 1);
      setDigits(Array(LENGTH).fill(""));
      window.setTimeout(() => focus(0), 0);
    } finally {
      setVerifying(false);
    }
  };

  const fill = (start: number, text: string) => {
    const incoming = text
      .replace(/\D/g, "")
      .slice(0, LENGTH - start)
      .split("");
    if (!incoming.length) return;
    const next = [...digits];
    incoming.forEach((d, k) => (next[start + k] = d));
    setDigits(next);
    setError(null);
    const joined = next.join("");
    if (joined.length === LENGTH && !next.includes("")) {
      inputs.current[LENGTH - 1]?.blur();
      void verify(joined);
    } else {
      focus(start + incoming.length);
    }
  };

  const onChange = (i: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[i] = "";
      setDigits(next);
      return;
    }
    // A whole code at once is the phone's SMS/email autofill.
    if (clean.length >= LENGTH) return fill(0, clean);
    // Typing over a filled box keeps only the new digit.
    fill(i, clean.length > 1 ? clean.slice(-1) : clean);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) {
        next[i] = "";
        setDigits(next);
      } else if (i > 0) {
        next[i - 1] = "";
        setDigits(next);
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      void verify();
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "");
    // A full code always starts at the first box, wherever it's pasted.
    fill(text.length >= LENGTH ? 0 : i, text);
  };

  const resend = async () => {
    if (resendLeft > 0 || resending) return;
    setResending(true);
    try {
      const next = await authService.resendSignupOtp({
        email: session.email,
        verificationId: session.verificationId,
      });
      onSessionChange(next);
      setResendAt(Date.now() + next.resendIn * 1000);
      setDigits(Array(LENGTH).fill(""));
      setError(null);
      setLocked(false);
      toast.success(`A new code is on its way to ${next.maskedEmail}`);
    } catch (err) {
      const { message, code: reason, retryAfter } = errorOf(err);
      if (reason === "SESSION_EXPIRED" || reason === "EMAIL_REGISTERED") {
        toast.error(message ?? "This sign-up has expired. Please fill in the form again.");
        onChangeEmail(true);
        return;
      }
      if (retryAfter) setResendAt(Date.now() + retryAfter * 1000);
      toast.error(authErrorMessage(err, "Couldn't send a new code. Please try again."));
    } finally {
      setResending(false);
    }
  };

  const disabled = verifying || locked;

  return (
    <div ref={rootRef} className="scroll-mt-6">
      <OtpHeading content={t} maskedEmail={session.maskedEmail} />

      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          void verify();
        }}
      >
        <fieldset disabled={disabled} aria-describedby="otp-help">
          <legend className="sr-only">Verification code</legend>
          <div
            key={shake}
            className={cn("flex justify-between gap-2 sm:gap-3", shake > 0 && "otp-shake")}
          >
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                value={d}
                onChange={(e) => onChange(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(i, e)}
                onPaste={(e) => onPaste(i, e)}
                onFocus={(e) => e.target.select()}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={i === 0 ? LENGTH : 1}
                aria-label={`Digit ${i + 1} of ${LENGTH}`}
                aria-invalid={!!error}
                className={cn(
                  "h-14 w-full min-w-0 rounded-xl border bg-white text-center text-2xl font-semibold tabular-nums text-[#11152e] shadow-[0_1px_2px_rgb(17_21_46/0.04)] outline-none transition-[border-color,box-shadow,background-color,transform] duration-200 sm:h-16 sm:text-[1.7rem]",
                  "focus:border-primary/60 focus:ring-4 focus:ring-primary/10 disabled:opacity-60",
                  d ? "border-primary/40 bg-[#faf8ff]" : "border-[#e9e7f2] hover:border-[#d9d3f0]",
                  error && "border-red-300 focus:border-red-400 focus:ring-red-100",
                )}
              />
            ))}
          </div>
        </fieldset>

        <div id="otp-help" aria-live="polite" className="mt-3 min-h-5 text-[13px]">
          {error ? (
            <span className="font-medium text-red-600">{error}</span>
          ) : expired ? (
            <span className="font-medium text-amber-700">
              This code has expired. Request a new one below.
            </span>
          ) : (
            <span className="text-[#727b91]">
              Code expires in{" "}
              <span className="font-semibold tabular-nums text-[#11152e]">
                {clock(expiresLeft)}
              </span>
            </span>
          )}
        </div>

        <Button
          type="submit"
          disabled={!complete || disabled}
          aria-busy={verifying}
          className="group mt-5 h-12 w-full rounded-xl bg-linear-to-r from-[#713cf5] to-[#6a42f0] text-[15px] font-semibold shadow-[0_10px_24px_-12px_rgb(113_60_245/0.9)] hover:from-[#6532ea] hover:to-[#5f37e6]"
        >
          {verifying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
            </>
          ) : (
            <>
              {t.otpButton}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={() => onChangeEmail()}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-medium text-[#727b91] transition-colors hover:bg-[#f0ecff] hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t.otpChangeEmail}
        </button>
        <span className="text-[#727b91]">
          {t.otpResendPrompt}{" "}
          {resendLeft > 0 ? (
            <span className="font-medium tabular-nums text-[#9aa1b5]">
              Resend in {clock(resendLeft)}
            </span>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={resending}
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-60"
            >
              {resending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
              {t.otpResendLabel}
            </button>
          )}
        </span>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-[#9aa1b5]">{t.otpSpamTip}</p>
    </div>
  );
}

/** The verification step's icon, heading, line and the (masked) address. */
export function OtpHeading({
  content: t,
  maskedEmail,
}: {
  content: SectionContent<typeof authForms>;
  maskedEmail: string;
}) {
  return (
    <>
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-linear-to-br from-[#efe9ff] to-[#e6ecff] text-primary ring-1 ring-[#e3dbff]">
        <MailCheck className="h-7 w-7" strokeWidth={1.75} />
      </div>
      <h1 className="mt-5 text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-[#11152e] sm:text-[2rem]">
        {t.otpTitle}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#727b91]">{t.otpText}</p>
      <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[#e9e7f2] bg-[#faf9ff] px-3 py-1.5 text-sm font-medium text-[#11152e]">
        <span className="truncate" title={maskedEmail}>
          {maskedEmail}
        </span>
      </p>
    </>
  );
}
