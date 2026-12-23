import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { SupportEmail } from "@/components/site/SupportEmail";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProfileAvatar } from "@/components/site/profile/AvatarPicker";
import { ChangePasswordForm } from "@/components/site/profile/ChangePasswordForm";
import { FieldError } from "@/components/site/profile/FieldError";
import { GENDER_OPTIONS, isGender } from "@/lib/avatars";
import {
  cleanProfile,
  invalidProps,
  PROFILE_LIMITS,
  validateProfile,
} from "@/lib/profile-validation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import * as userService from "@/services/userService";
import { unwrapItem } from "@/lib/api-unwrap";
import { setAuth, getToken, getUser } from "@/lib/auth-store";
import * as authService from "@/services/authService";
import { toast } from "sonner";
import {
  Settings,
  CheckCircle2,
  Bell,
  KeyRound,
  Trash2,
  ChevronRight,
  Headphones,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  component: ProfilePage,
});

const TABS = [
  "Profile Information",
  "Notification Settings",
  "Privacy & Security",
  "Account Settings",
] as const;

type ProfileState = {
  name?: string;
  email?: string;
  mobile?: string;
  username?: string;
  address?: string;
  country?: string;
  city?: string;
  profilePicture?: string;
  _id?: string;
  gender?: string;
  avatar?: string;
  notificationPrefs?: userService.NotificationPrefs;
};

function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileState>({});
  // Picture changes wait for Save Changes: at most one of these is set.
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [pendingAvatar, setPendingAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Profile Information");
  const [pwdOpen, setPwdOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const queryClient = useQueryClient();
  const [savingPrefs, setSavingPrefs] = useState(false);
  const examAlertsOn = profile.notificationPrefs?.examAlerts !== false;

  // Saves straight away; reverts the switch if the save fails.
  const setExamAlerts = async (on: boolean) => {
    const before = profile.notificationPrefs;
    setProfile((p) => ({ ...p, notificationPrefs: { ...p.notificationPrefs, examAlerts: on } }));
    setSavingPrefs(true);
    try {
      await userService.updateNotificationPrefs({ examAlerts: on });
      // The bell and the notifications page now include or skip exam alerts.
      queryClient.invalidateQueries({ queryKey: ["my-notifications"] });
      toast.success(
        on ? "Exam alert notifications turned on" : "Exam alert notifications turned off",
      );
    } catch (err) {
      setProfile((p) => ({ ...p, notificationPrefs: before }));
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(message ?? "Could not save notification settings");
    } finally {
      setSavingPrefs(false);
    }
  };

  useEffect(() => {
    userService
      .getMe()
      .then((res) => setProfile(unwrapItem(res) ?? {}))
      .catch(() => toast.error("Could not load profile"))
      .finally(() => setLoading(false));
  }, []);

  const FIELDS: (keyof ProfileState)[] = [
    "name",
    "email",
    "mobile",
    "username",
    "address",
    "country",
    "city",
  ];
  const completion = Math.round((FIELDS.filter((f) => profile[f]).length / FIELDS.length) * 100);

  // Errors show after the first Save attempt, then update as the user types.
  const [attempted, setAttempted] = useState(false);
  const errors = attempted ? validateProfile(profile) : {};

  const save = async () => {
    setAttempted(true);
    if (Object.keys(validateProfile(profile)).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const res = await userService.updateMe({
        ...cleanProfile(profile),
        gender: isGender(profile.gender) ? profile.gender : undefined,
        profilePicture: pictureFile ?? undefined,
        avatar: pendingAvatar ?? undefined,
      });
      const updated = unwrapItem<any>(res);
      if (updated) {
        setProfile((p) => ({ ...p, ...updated }));
        setPictureFile(null);
        setPendingAvatar(null);
        const token = getToken();
        const current = getUser();
        if (token && current) {
          setAuth(token, {
            ...current,
            name: updated.name ?? current.name,
            email: updated.email ?? current.email,
            mobile: updated.mobile ?? current.mobile,
            username: updated.username ?? current.username,
            profilePicture: updated.profilePicture ?? current.profilePicture,
            gender: updated.gender ?? current.gender,
            avatar: updated.avatar ?? current.avatar,
          });
        }
      }
      toast.success("Profile updated successfully");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6"
    >
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-display font-extrabold tracking-tight text-gradient-primary">
              Profile Settings
            </h1>
            <Settings className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your profile, preferences and account settings
          </p>
        </div>

        <div className="border-b border-border">
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            {TABS.map((t) => {
              const active = activeTab === t;
              return (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`relative pb-3 text-sm font-medium transition-colors ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                  {active && (
                    <motion.div
                      layoutId="profile-tab-underline"
                      className="absolute -bottom-px left-0 right-0 h-0.5 bg-primary rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "Profile Information" && (
          <>
            <Card className="p-6 shadow-sm">
              <h3 className="font-display font-bold text-base mb-5">Personal Information</h3>

              <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6">
                <div className="flex md:block justify-center">
                  {loading ? (
                    <div className="h-28 w-28 rounded-full skeleton-shimmer" aria-hidden />
                  ) : (
                    <ProfileAvatar
                      user={profile}
                      pendingPhoto={pictureFile}
                      onPhotoSelected={(file) => {
                        setPictureFile(file);
                        setPendingAvatar(null);
                      }}
                      pendingAvatar={pendingAvatar}
                      onAvatarSelected={(id) => {
                        setPendingAvatar(id);
                        setPictureFile(null);
                      }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label
                      htmlFor="profile-name"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Full Name
                    </Label>
                    <Input
                      id="profile-name"
                      autoComplete="name"
                      maxLength={PROFILE_LIMITS.name}
                      {...invalidProps("profile-name-error", errors.name)}
                      value={profile.name ?? ""}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      placeholder="Your full name"
                      disabled={loading}
                    />
                    <FieldError id="profile-name-error" message={errors.name} />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-email"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Email Address
                    </Label>
                    <div className="relative">
                      <Input
                        id="profile-email"
                        type="email"
                        autoComplete="email"
                        maxLength={PROFILE_LIMITS.email}
                        value={profile.email ?? ""}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        {...invalidProps("profile-email-error", errors.email, "pr-24")}
                        disabled={loading}
                      />
                      <Badge className="absolute right-2 top-1/2 -translate-y-1/2 bg-success/15 text-success border-0 hover:bg-success/15 text-[10px] gap-1 px-2">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </Badge>
                    </div>
                    <FieldError id="profile-email-error" message={errors.email} />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-username"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Username
                    </Label>
                    <Input
                      id="profile-username"
                      autoComplete="username"
                      maxLength={30}
                      {...invalidProps("profile-username-error", errors.username)}
                      value={profile.username ?? ""}
                      onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                      placeholder="e.g. jane_doe"
                      disabled={loading}
                    />
                    <FieldError id="profile-username-error" message={errors.username} />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-gender"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Gender
                    </Label>
                    <Select
                      value={isGender(profile.gender) ? profile.gender : undefined}
                      onValueChange={(v) => setProfile({ ...profile, gender: v })}
                      disabled={loading}
                    >
                      <SelectTrigger id="profile-gender">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {GENDER_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-mobile"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Mobile Number
                    </Label>
                    <Input
                      id="profile-mobile"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={16}
                      {...invalidProps("profile-mobile-error", errors.mobile)}
                      value={profile.mobile ?? ""}
                      onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                      placeholder="10-digit mobile number"
                      disabled={loading}
                    />
                    <FieldError id="profile-mobile-error" message={errors.mobile} />
                  </div>
                  <div className="md:col-span-2">
                    <Label
                      htmlFor="profile-address"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Address
                    </Label>
                    <Input
                      id="profile-address"
                      autoComplete="street-address"
                      maxLength={PROFILE_LIMITS.address}
                      {...invalidProps("profile-address-error", errors.address)}
                      value={profile.address ?? ""}
                      onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                      placeholder="Street address"
                      disabled={loading}
                    />
                    <FieldError id="profile-address-error" message={errors.address} />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-city"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      City
                    </Label>
                    <Input
                      id="profile-city"
                      autoComplete="address-level2"
                      maxLength={PROFILE_LIMITS.city}
                      {...invalidProps("profile-city-error", errors.city)}
                      value={profile.city ?? ""}
                      onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                      disabled={loading}
                    />
                    <FieldError id="profile-city-error" message={errors.city} />
                  </div>
                  <div>
                    <Label
                      htmlFor="profile-country"
                      className="text-xs text-muted-foreground mb-1.5 block"
                    >
                      Country
                    </Label>
                    <Input
                      id="profile-country"
                      autoComplete="country-name"
                      maxLength={PROFILE_LIMITS.country}
                      {...invalidProps("profile-country-error", errors.country)}
                      value={profile.country ?? ""}
                      onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                      disabled={loading}
                    />
                    <FieldError id="profile-country-error" message={errors.country} />
                  </div>

                  <div className="md:col-span-2 flex justify-end">
                    <Button onClick={save} disabled={saving || loading} className="px-6">
                      {saving ? "Saving…" : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 shadow-sm">
              <h3 className="font-display font-bold text-base mb-5">Quick Settings</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <QuickCard
                  icon={Bell}
                  iconBg="bg-purple-50 text-purple-600"
                  title="Notification Settings"
                  desc="Manage how you receive alerts and updates."
                  onClick={() => setActiveTab("Notification Settings")}
                />
                <QuickCard
                  icon={KeyRound}
                  iconBg="bg-orange-50 text-orange-600"
                  title="Change Password"
                  desc="Update your password regularly for security."
                  onClick={() => setPwdOpen(true)}
                />
              </div>
            </Card>
          </>
        )}

        {activeTab === "Notification Settings" && (
          <Card className="p-6 shadow-sm space-y-3 text-sm">
            <h3 className="font-display font-bold">Notification Settings</h3>
            <label className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
              <span>
                <span className="block">Notify me about exam alerts</span>
                <span className="block text-xs text-muted-foreground mt-0.5">
                  In-app notifications when exam dates, forms or admit cards are announced.
                </span>
              </span>
              <Switch
                checked={examAlertsOn}
                onCheckedChange={setExamAlerts}
                disabled={loading || savingPrefs}
                aria-label="Notify me about exam alerts"
              />
            </label>
            {/*
              Hidden until the site actually sends these (no email sending or
              digest exists yet, and answer keys were removed). Each needs a
              saved preference like examAlerts above and something that
              respects it.
            {[
              "Email me about new mock tests",
              "Daily current affairs digest",
              "Result and answer-key updates",
            ].map((label) => (
              <label key={label} className="flex items-center justify-between border-b border-border py-3 last:border-0">
                <span>{label}</span>
                <input type="checkbox" defaultChecked className="h-4 w-8 accent-primary" />
              </label>
            ))}
            */}
          </Card>
        )}

        {activeTab === "Privacy & Security" && (
          <Card className="p-6 shadow-sm space-y-4">
            <h3 className="font-display font-bold">Privacy & Security</h3>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setPwdOpen(true)}>
                <KeyRound className="h-4 w-4 mr-2" /> Change Password
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  authService.logout();
                  navigate({ to: "/" });
                }}
              >
                Sign out
              </Button>
            </div>
          </Card>
        )}

        {activeTab === "Account Settings" && (
          <Card className="p-6 shadow-sm space-y-3">
            <h3 className="font-display font-bold">Account Settings</h3>
            <p className="text-sm text-muted-foreground">Manage your account-level options.</p>
            {getUser()?.role === "admin" ? (
              // The server refuses this for admins too (see DELETE /users/me).
              <p className="text-sm text-muted-foreground">
                Admin accounts can't be deleted here. Another admin can deactivate this account from
                Users.
              </p>
            ) : (
              <Button variant="destructive" onClick={() => setDelOpen(true)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete Account
              </Button>
            )}
          </Card>
        )}
      </div>

      <aside className="space-y-5">
        <Card className="p-5 shadow-sm">
          <h4 className="font-display font-bold text-sm mb-4">Profile Completion</h4>
          <div className="flex items-center gap-4">
            <CircularProgress value={completion} />
            <div>
              <div className="font-display font-semibold text-sm">
                {completion === 100 ? "All set!" : "Almost there."}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Add your name and email to complete your profile.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5 shadow-sm bg-primary/5 border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <Headphones className="h-4 w-4 text-primary" />
            <h4 className="font-display font-bold text-sm">Need Help?</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Facing issues with your account? Our support team is here to help you.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="w-full border-primary text-primary hover:bg-primary/10"
            onClick={() => setSupportOpen(true)}
          >
            Contact Support
          </Button>
        </Card>
      </aside>

      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Enter your current password and choose a new one.</DialogDescription>
          </DialogHeader>
          <ChangePasswordForm onClose={() => setPwdOpen(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Account</DialogTitle>
            <DialogDescription>
              This permanently deletes your account, your test results and your reading streak. This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {delOpen && (
            <DeleteAccountForm
              onClose={() => setDelOpen(false)}
              onDeleted={() => {
                queryClient.clear();
                authService.logout();
                navigate({ to: "/" });
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contact Support</DialogTitle>
            <DialogDescription>We're happy to help.</DialogDescription>
          </DialogHeader>
          <SupportForm onClose={() => setSupportOpen(false)} />
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function QuickCard({
  icon: Icon,
  iconBg,
  title,
  desc,
  onClick,
}: {
  icon: any;
  iconBg: string;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className="text-left p-4 rounded-lg border border-border bg-card hover:shadow-md transition-all group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`h-10 w-10 rounded-lg grid place-items-center ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
      </div>
      <div className="font-display font-semibold text-sm mb-1">{title}</div>
      <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
    </motion.button>
  );
}

function CircularProgress({ value }: { value: number }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="relative h-20 w-20 flex-none">
      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 70 70">
        <circle cx="35" cy="35" r={r} className="stroke-muted" strokeWidth="6" fill="none" />
        <motion.circle
          cx="35"
          cy="35"
          r={r}
          className="stroke-success"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center font-display font-bold text-sm">
        {value}%
      </div>
    </div>
  );
}

function DeleteAccountForm({ onClose, onDeleted }: { onClose: () => void; onDeleted: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return toast.error("Enter your password to confirm");
    setBusy(true);
    try {
      await userService.deleteMe(password);
      toast.success("Your account has been deleted");
      onDeleted();
    } catch (err) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(message ?? "Could not delete your account");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="delete-password">Enter your password to confirm</Label>
        <Input
          id="delete-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" disabled={busy || !password}>
          {busy ? "Deleting…" : "Yes, delete my account"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function SupportForm({ onClose }: { onClose: () => void }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        Please reach out to us here and we'll get back to you:
      </p>
      <p>
        <SupportEmail className="font-semibold text-primary hover:underline" />
      </p>
      <DialogFooter>
        <Button onClick={onClose}>Close</Button>
      </DialogFooter>
    </div>
  );
}
