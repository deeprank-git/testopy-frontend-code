import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/PageHeader";
import { ErrorState } from "@/components/admin/EmptyState";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/site/profile/FieldError";
import {
  cleanProfile,
  invalidProps,
  PROFILE_LIMITS,
  validateProfile,
} from "@/lib/profile-validation";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileAvatar } from "@/components/site/profile/AvatarPicker";
import { ChangePasswordForm } from "@/components/site/profile/ChangePasswordForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { unwrapItem } from "@/lib/api-unwrap";
import * as userService from "@/services/userService";
import { getToken, getUser, setAuth } from "@/lib/auth-store";
import { UploadInfo } from "@/components/site/UploadInfo";

export const Route = createFileRoute("/admin-dashboard/profile")({
  component: AdminProfilePage,
});

type FormState = {
  name: string;
  email: string;
  username: string;
  mobile: string;
  address: string;
  city: string;
  country: string;
  profilePicture: string;
  _id?: string;
  gender?: string;
  avatar?: string;
};

const emptyForm: FormState = {
  name: "",
  email: "",
  username: "",
  mobile: "",
  address: "",
  city: "",
  country: "",
  profilePicture: "",
};

function AdminProfilePage() {
  useBreadcrumbs([{ label: "Profile" }]);
  const [form, setForm] = useState<FormState>(emptyForm);
  // Picture changes wait for Save Changes: at most one of these is set.
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [pendingAvatar, setPendingAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // A failed load must not leave an empty form that Save would write back
  // over the real values.
  const [loadFailed, setLoadFailed] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    setLoadFailed(false);
    userService
      .getMe()
      .then((res) => {
        const data = unwrapItem<any>(res);
        if (data) {
          setForm((f) => ({
            ...f,
            name: data.name ?? "",
            email: data.email ?? "",
            username: data.username ?? "",
            mobile: data.mobile ?? "",
            address: data.address ?? "",
            city: data.city ?? "",
            country: data.country ?? "",
            profilePicture: data.profilePicture ?? "",
            _id: data._id,
            gender: data.gender,
            avatar: data.avatar,
          }));
        }
      })
      .catch(() => {
        setLoadFailed(true);
        toast.error("Could not load profile");
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const onFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      setPictureFile(file);
      setPendingAvatar(null);
    }
  };

  // Errors show after the first Save attempt, then update as the admin types.
  const [attempted, setAttempted] = useState(false);
  const errors = attempted ? validateProfile(form) : {};
  const save = () => {
    setAttempted(true);
    if (Object.keys(validateProfile(form)).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    saveMut.mutate();
  };

  const saveMut = useMutation({
    mutationFn: () =>
      userService.updateMe({
        ...cleanProfile(form),
        profilePicture: pictureFile ?? undefined,
        avatar: pendingAvatar ?? undefined,
      }),
    onSuccess: (res) => {
      const updated = unwrapItem<any>(res);
      if (updated) {
        setForm((f) => ({
          ...f,
          ...updated,
          profilePicture: updated.profilePicture ?? f.profilePicture,
        }));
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
            avatar: updated.avatar ?? current.avatar,
          });
        }
      }
      toast.success("Profile updated");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? "Could not update profile"),
  });

  if (loadFailed) {
    return (
      <div>
        <PageHeader
          title="Profile Settings"
          description="Manage your personal admin account details."
        />
        <ErrorState what="profile" onRetry={load} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Profile Settings"
        description="Manage your personal admin account details."
      />
      {/* Wide screens: account details beside the password card */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-6">
            <ProfileAvatar
              size="md"
              user={form}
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
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileSelected}
              />
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Change Picture
                </Button>
                <UploadInfo spec="profilePhoto" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="admin-profile-name">Name</Label>
                <Input
                  id="admin-profile-name"
                  autoComplete="name"
                  maxLength={PROFILE_LIMITS.name}
                  {...invalidProps("admin-profile-name-error", errors.name)}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <FieldError id="admin-profile-name-error" message={errors.name} />
              </div>
              <div>
                <Label htmlFor="admin-profile-email">Email</Label>
                <Input
                  id="admin-profile-email"
                  type="email"
                  autoComplete="email"
                  maxLength={PROFILE_LIMITS.email}
                  {...invalidProps("admin-profile-email-error", errors.email)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <FieldError id="admin-profile-email-error" message={errors.email} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="admin-profile-username">Username</Label>
                <Input
                  id="admin-profile-username"
                  autoComplete="username"
                  maxLength={30}
                  {...invalidProps("admin-profile-username-error", errors.username)}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="e.g. admin_jane"
                />
                <FieldError id="admin-profile-username-error" message={errors.username} />
              </div>
              <div>
                <Label htmlFor="admin-profile-mobile">Mobile Number</Label>
                <Input
                  id="admin-profile-mobile"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={16}
                  {...invalidProps("admin-profile-mobile-error", errors.mobile)}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="10-digit mobile number"
                />
                <FieldError id="admin-profile-mobile-error" message={errors.mobile} />
              </div>
            </div>
            <div>
              <Label htmlFor="admin-profile-address">Address</Label>
              <Input
                id="admin-profile-address"
                autoComplete="street-address"
                maxLength={PROFILE_LIMITS.address}
                {...invalidProps("admin-profile-address-error", errors.address)}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
              <FieldError id="admin-profile-address-error" message={errors.address} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="admin-profile-city">City</Label>
                <Input
                  id="admin-profile-city"
                  autoComplete="address-level2"
                  maxLength={PROFILE_LIMITS.city}
                  {...invalidProps("admin-profile-city-error", errors.city)}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
                <FieldError id="admin-profile-city-error" message={errors.city} />
              </div>
              <div>
                <Label htmlFor="admin-profile-country">Country</Label>
                <Input
                  id="admin-profile-country"
                  autoComplete="country-name"
                  maxLength={PROFILE_LIMITS.country}
                  {...invalidProps("admin-profile-country-error", errors.country)}
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
                <FieldError id="admin-profile-country-error" message={errors.country} />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button onClick={save} disabled={saveMut.isPending}>
                {saveMut.isPending ? "Saving…" : "Save Changes"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setAttempted(false);
                  load();
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-3 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between xl:flex-col xl:items-stretch">
          <div>
            <h3 className="font-display font-semibold">Password</h3>
            <p className="text-sm text-muted-foreground">
              Update your password regularly for security.
            </p>
          </div>
          <Button variant="outline" onClick={() => setPwdOpen(true)}>
            <KeyRound className="mr-2 h-4 w-4" /> Change Password
          </Button>
        </Card>
      </div>

      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Enter your current password and choose a new one.</DialogDescription>
          </DialogHeader>
          <ChangePasswordForm onClose={() => setPwdOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
