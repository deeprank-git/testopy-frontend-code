import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, Phone, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import * as authService from "@/services/authService";
import { Logo } from "@/components/site/Logo";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  AuthCommunity,
  AuthField,
  AuthVisual,
  GenderChoice,
  PasswordField,
} from "@/components/site/auth/AuthParts";
import { useSiteStats } from "@/hooks/use-site-stats";
import { normalizeMobile } from "@/lib/mobile";
import { showSessionToast } from "@/components/site/SessionToast";
import { EmailOtpStep } from "@/components/site/auth/EmailOtpStep";
import type { SignupOtpSession } from "@/services/authService";

const search = z.object({
  mode: z.enum(["login", "signup"]).optional(),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => search.parse(s),
  head: () => ({
    meta: [
      { title: "Login / Sign Up — Testopy" },
      {
        name: "description",
        content: "Access your Testopy account to track your preparation and take mock tests.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode = "login", redirect } = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    // Admins sign in here too; without a redirect they land on their dashboard.
    if (!loading && user)
      navigate({
        to: (redirect as never) ?? (user.role === "admin" ? "/admin-dashboard" : "/dashboard"),
      });
  }, [user, loading, redirect, navigate]);

  const isLogin = mode === "login";
  const { data: stats } = useSiteStats();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fafaff] px-3 py-3 sm:px-6 sm:py-6 lg:grid lg:place-items-center lg:py-8">
      {/* Quiet page backdrop: two soft lavender lights. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="auth-drift absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-[#ece6ff] blur-3xl" />
        <div className="auth-drift-reverse absolute -bottom-48 -right-40 h-[34rem] w-[34rem] rounded-full bg-[#e6ecff] blur-3xl" />
      </div>

      <main className="relative mx-auto grid w-full max-w-[1240px] overflow-hidden rounded-[32px] border border-[#e9e7f2] bg-white p-2.5 shadow-[0_1px_2px_rgb(17_21_46/0.04),0_40px_80px_-40px_rgb(76_45_180/0.35)] motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-[0.98] motion-safe:duration-500 lg:grid-cols-[46fr_54fr]">
        <section className="flex flex-col px-5 pb-6 pt-5 sm:px-10 sm:pb-8 sm:pt-8 lg:px-14 lg:py-10">
          <div className="mx-auto flex w-full max-w-[420px] items-center justify-between">
            <Logo />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#727b91] transition-colors hover:bg-[#f0ecff] hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
          </div>

          {/* Keyed so switching login ⇄ sign-up fades the form in. */}
          <div
            key={mode}
            className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 lg:py-10"
          >
            {isLogin ? <LoginForm /> : <SignupForm />}
          </div>

          <div className="mx-auto w-full max-w-[420px]">
            <AuthCommunity students={stats?.students} />
          </div>
        </section>

        <aside className="order-last lg:order-none">
          <AuthVisual />
        </aside>
      </main>
    </div>
  );
}

/** Headline + supporting line above each form. */
function FormHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header>
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-[#11152e] sm:text-[2rem]">
        {title}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#727b91]">{subtitle}</p>
    </header>
  );
}

function SubmitButton({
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
      className="group h-12 w-full rounded-xl bg-linear-to-r from-[#713cf5] to-[#6a42f0] text-[15px] font-semibold shadow-[0_10px_24px_-12px_rgb(113_60_245/0.9)] hover:from-[#6532ea] hover:to-[#5f37e6]"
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

function SwitchMode({ to }: { to: "login" | "signup" }) {
  return (
    <p className="mt-6 text-center text-sm text-[#727b91]">
      {to === "signup" ? "Don't have an account?" : "Already have an account?"}{" "}
      <Link
        to="/auth"
        search={((prev: Record<string, unknown>) => ({ ...prev, mode: to })) as never}
        className="font-semibold text-primary underline-offset-4 hover:underline"
      >
        {to === "signup" ? "Sign Up" : "Log In"}
      </Link>
    </p>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.login({ email, password });
      showSessionToast("Welcome back!");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <FormHeading
        title="Welcome to Testopy"
        subtitle="Continue your preparation and stay on track towards your goals."
      />

      <form onSubmit={submit} className="mt-8 space-y-5">
        <AuthField
          id="email"
          label="Email Address"
          icon={Mail}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <PasswordField
          id="password"
          label="Password"
          icon={Lock}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          aside={
            <button
              type="button"
              className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => setForgotOpen(true)}
            >
              Forgot Password?
            </button>
          }
        />
        <div className="pt-1">
          <SubmitButton busy={loading} busyLabel="Signing in…">
            Log In
          </SubmitButton>
        </div>
      </form>
      <SwitchMode to="signup" />

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
    </div>
  );
}

function ForgotPasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setStep("email");
    setEmail("");
    setOtp("");
    setPassword("");
    setConfirm("");
  };

  const close = () => {
    onOpenChange(false);
    reset();
  };

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.requestPasswordReset({ email });
      toast.success("If that email is registered, a code has been sent.");
      setStep("otp");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Error sending reset code");
    } finally {
      setSubmitting(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords don't match");
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword({ email, otp, newPassword: password });
      setStep("done");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Invalid or expired code");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : close())}>
      <DialogContent>
        {step === "email" && (
          <>
            <DialogHeader>
              <DialogTitle>Reset your password</DialogTitle>
              <DialogDescription>
                Enter the email address associated with your account and we'll send you a one-time
                code to reset your password.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <Label htmlFor="forgot-email">Email</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Sending…" : "Send Code"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <DialogHeader>
              <DialogTitle>Enter the code</DialogTitle>
              <DialogDescription>
                We sent a 6-digit code to {email}. It expires in 10 minutes.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submitOtp} className="space-y-4">
              <div>
                <Label htmlFor="otp">OTP</Label>
                <Input
                  id="otp"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code"
                />
              </div>
              <div>
                <Label htmlFor="otp-new-password">New Password</Label>
                <Input
                  id="otp-new-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>
              <div>
                <Label htmlFor="otp-confirm-password">Confirm Password</Label>
                <Input
                  id="otp-confirm-password"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>
              <div className="text-right">
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={requestOtp as any}
                  disabled={submitting}
                >
                  Resend code
                </button>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setStep("email")}>
                  Back
                </Button>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Resetting…" : "Reset Password"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}

        {step === "done" && (
          <>
            <DialogHeader>
              <DialogTitle>Password reset</DialogTitle>
              <DialogDescription>
                Your password has been updated. You can now log in with your new password.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button className="w-full" onClick={close}>
                Back to Login
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Sign-up is two steps: the form, then the emailed 6-digit code. The account
// is only created (server-side) once the code checks out; the form keeps
// its values so "Change Email" returns to it as it was.
function SignupForm() {
  const [session, setSession] = useState<SignupOtpSession | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accept, setAccept] = useState(true);
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [loading, setLoading] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTaken(false);
    const mobileNumber = normalizeMobile(mobile);
    if (!fullName.trim()) return toast.error("Please enter your full name");
    if (!gender) return toast.error("Please select your gender");
    if (!EMAIL_RE.test(email.trim())) return toast.error("Please enter a valid email address");
    if (!mobile.trim()) return toast.error("Please enter your mobile number");
    if (!mobileNumber) return toast.error("Please enter a valid 10-digit mobile number");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirm) return toast.error("Passwords don't match");
    if (!accept) return toast.error("Please accept the Terms & Conditions");
    setLoading(true);
    try {
      const res = await authService.sendSignupOtp({
        name: fullName.trim(),
        email: email.trim(),
        mobile: mobileNumber,
        password,
        confirmPassword: confirm,
        gender,
        acceptTerms: accept,
      });
      setSession(res);
      toast.success(`Verification code sent to ${res.maskedEmail}`);
    } catch (err) {
      const data = (err as { response?: { data?: { code?: string; message?: string } } })?.response?.data;
      if (data?.code === "EMAIL_REGISTERED") setEmailTaken(true);
      toast.error(data?.message ?? "Couldn't send the verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (session) {
    return (
      <div key="otp" className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-4 motion-safe:duration-300">
        <EmailOtpStep
          session={session}
          onSessionChange={setSession}
          onChangeEmail={() => {
            setSession(null);
            window.setTimeout(() => document.getElementById("em")?.focus(), 50);
          }}
          onVerified={() => {
            // verifySignupOtp has already stored the session (tokens + user).
            showSessionToast("Email verified — welcome to Testopy!");
            navigate({ to: (redirect as never) ?? "/dashboard" });
          }}
        />
      </div>
    );
  }

  return (
    <div key="form" className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <FormHeading
        title="Create Your Testopy Account"
        subtitle="Join fellow aspirants preparing for a better future."
      />

      <form onSubmit={submit} className="mt-7 space-y-4">
        <AuthField
          id="fn"
          label="Full Name"
          icon={User}
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter your full name"
        />
        <GenderChoice value={gender} onChange={setGender} />
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            id="em"
            label="Email Address"
            icon={Mail}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailTaken(false);
            }}
            aria-invalid={emailTaken}
            placeholder="you@example.com"
          />
          <AuthField
            id="mobile"
            label="Mobile Number"
            icon={Phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={16}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit number"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            id="pw"
            label="Password"
            icon={Lock}
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="6+ characters"
          />
          <PasswordField
            id="cpw"
            label="Confirm Password"
            icon={Lock}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat it"
          />
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-[#727b91]">
          <Checkbox
            checked={accept}
            onCheckedChange={(v) => setAccept(!!v)}
            className="mt-0.5 rounded-[5px] border-[#cfc8e6] data-[state=checked]:border-primary"
          />
          <span>
            I agree to the{" "}
            <a
              href="/pages/terms-and-conditions"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Terms & Conditions
            </a>{" "}
            and{" "}
            <a
              href="/pages/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Privacy Policy
            </a>
            .
          </span>
        </label>
        {emailTaken && (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-800">
            This email already has a Testopy account.{" "}
            <Link
              to="/auth"
              search={((prev: Record<string, unknown>) => ({ ...prev, mode: "login" })) as never}
              className="font-semibold underline underline-offset-2"
            >
              Log in instead
            </Link>
          </p>
        )}
        <SubmitButton busy={loading} busyLabel="Sending verification code…">
          Continue with Email Verification
        </SubmitButton>
      </form>
      <SwitchMode to="login" />
    </div>
  );
}
