import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/PageHeader";
import { ErrorState } from "@/components/admin/EmptyState";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const saveMut = useMutation({
    mutationFn: () =>
      userService.updateMe({
        name: form.name,
        email: form.email,
        username: form.username,
        mobile: form.mobile,
        address: form.address,
        city: form.city,
        country: form.country,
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
      <div className="max-w-2xl">
        <PageHeader title="Profile Settings" description="Manage your personal admin account details." />
        <ErrorState what="profile" onRetry={load} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-2xl space-y-4">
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
    <div className="max-w-2xl">
      <PageHeader
        title="Profile Settings"
        description="Manage your personal admin account details."
      />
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Username</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g. admin_jane"
              />
            </div>
            <div>
              <Label>Mobile Number</Label>
              <Input
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="e.g. +91 98765 43210"
              />
            </div>
          </div>
          <div>
            <Label>Address</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <Label>Country</Label>
              <Input
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending}>
              {saveMut.isPending ? "Saving…" : "Save Changes"}
            </Button>
            <Button variant="outline" onClick={load}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <Card className="mt-6 flex flex-col gap-3 p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display font-semibold">Password</h3>
          <p className="text-sm text-muted-foreground">Update your password regularly for security.</p>
        </div>
        <Button variant="outline" onClick={() => setPwdOpen(true)}>
          <KeyRound className="mr-2 h-4 w-4" /> Change Password
        </Button>
      </Card>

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
