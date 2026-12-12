import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/card";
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
import { setAuth } from "@/lib/auth-store";
import { Logo } from "@/components/site/Logo";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { toast } from "sonner";
import authImg from "@/assets/auth-illustration.png";
import { useSiteStats } from "@/hooks/use-site-stats";
import { formatCount } from "@/lib/stats";
import { normalizeMobile } from "@/lib/mobile";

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
    <div className="min-h-screen bg-hero-radial flex flex-col">
      <div className="container mx-auto px-4 py-6">
        <Logo />
      </div>
      <div className="flex-1 grid place-items-center px-4 pb-10">
        <Card className="w-full max-w-5xl grid md:grid-cols-[1fr_1.1fr] overflow-hidden">
          <aside className="hidden md:flex flex-col justify-between p-8 bg-gradient-to-br from-primary/10 via-primary/5 to-background">
            <div>
              <h2 className="text-2xl font-display font-extrabold">
                {isLogin ? "Welcome Back!" : "Create Your Account"}
              </h2>
              <p className="mt-2 text-muted-foreground">
                {isLogin
                  ? "Login to continue your preparation and track your progress."
                  : stats && stats.students > 0
                    ? `Join ${formatCount(stats.students)} aspirants preparing for a better future.`
                    : "Start preparing for a better future."}
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {[
                  ["📝 Mock Tests", "Practice with exam-level mock tests."],
                  ["🗞 Current Affairs", "Stay updated with the latest current affairs."],
                  ["📚 Exam Alerts", "Dates, admit cards and results for upcoming exams."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <span className="text-xl">{t.split(" ")[0]}</span>
                    <div>
                      <div className="font-semibold">{t.split(" ").slice(1).join(" ")}</div>
                      <div className="text-xs text-muted-foreground">{d}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <img
              src={authImg}
              alt=""
              width={400}
              height={400}
              loading="lazy"
              className="mx-auto h-44 w-auto"
            />
          </aside>
          <section className="p-8">{isLogin ? <LoginForm /> : <SignupForm />}</section>
        </Card>
      </div>
    </div>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.login({ email, password });
      toast.success("Signed in");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-display font-extrabold">Login to Your Account</h1>
      <p className="text-sm text-muted-foreground mt-1">Enter your credentials to access your account</p>

      <form onSubmit={submit} className="space-y-4 mt-6">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={show ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              onClick={() => setShow((v) => !v)}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="text-right mt-1.5">
            <button
              type="button"
              className="text-xs text-primary hover:underline"
              onClick={() => setForgotOpen(true)}
            >
              Forgot Password?
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Signing in…" : "Login"}
        </Button>
      </form>
      <p className="text-sm text-center mt-5 text-muted-foreground">
        Don't have an account?{" "}
        <Link
          to="/auth"
          search={((prev: Record<string, unknown>) => ({ ...prev, mode: "signup" })) as never}
          className="text-primary font-medium"
        >
          Sign Up
        </Link>
      </p>

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
    </div>
  );
}

function ForgotPasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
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
                Enter the email address associated with your account and we'll send you a one-time code
                to reset your password.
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

function SignupForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accept, setAccept] = useState(true);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mobileNumber = normalizeMobile(mobile);
    if (!mobile.trim()) return toast.error("Please enter your mobile number");
    if (!mobileNumber) return toast.error("Please enter a valid 10-digit mobile number");
    if (password !== confirm) return toast.error("Passwords don't match");
    if (!accept) return toast.error("Please accept the Terms");
    setLoading(true);
    try {
      const res = await authService.register({ name: fullName, email, mobile: mobileNumber, password });
      setAuth(res.token, res.user);
      toast.success("Account created");
      navigate({ to: (redirect as never) ?? "/dashboard" });
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-display font-extrabold">Sign Up</h1>
      <p className="text-sm text-muted-foreground mt-1">Create an account to get started</p>

      <form onSubmit={submit} className="space-y-3 mt-6">
        {/* <div>
          <Label htmlFor="fn">Full Name</Label>
          <Input
            id="fn"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
          />
        </div> */}
        <div>
          <Label htmlFor="em">Email Address</Label>
          <Input
            id="em"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
          />
        </div>
        <div>
          <Label htmlFor="mobile">Mobile Number</Label>
          <Input
            id="mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={16}
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit mobile number"
          />
        </div>
        <div>
          <Label htmlFor="pw">Password</Label>
          <Input
            id="pw"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
          />
        </div>
        <div>
          <Label htmlFor="cpw">Confirm Password</Label>
          <Input
            id="cpw"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm your password"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={accept} onCheckedChange={(v) => setAccept(!!v)} />I agree to the{" "}
          <a href="/pages/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Terms & Conditions
          </a>{" "}
          and{" "}
          <a href="/pages/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Privacy Policy
          </a>
          .
        </label>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Creating…" : "Sign Up"}
        </Button>
      </form>
      <p className="text-sm text-center mt-5 text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/auth"
          search={((prev: Record<string, unknown>) => ({ ...prev, mode: "login" })) as never}
          className="text-primary font-medium"
        >
          Login
        </Link>
      </p>
    </div>
  );
}
