import { useEffect, useRef, useState } from "react";
import { Camera, Check, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserAvatar } from "@/components/brand/UserAvatar";
import {
  AVATARS,
  AVATAR_LABELS,
  avatarUrl,
  isGender,
  resolveAvatar,
  type AvatarUser,
  type Gender,
} from "@/lib/avatars";
import { updateStoredUser } from "@/lib/auth-store";
import * as userService from "@/services/userService";
import { unwrapItem } from "@/lib/api-unwrap";

type PickerUser = AvatarUser & { name?: string | null; profilePicture?: string | null };

const COLLECTION_LABEL: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  unspecified: "Neutral",
};

/**
 * The avatar on a profile page with its camera button. The button opens the
 * gallery; the choice is saved to the account straight away (PUT /users/me)
 * and pushed into the stored session so every header updates immediately.
 *
 * `pendingPhoto` is an uploaded file not saved yet — the page's own Save
 * button sends it, as before.
 */
export function ProfileAvatar({
  user,
  pendingPhoto,
  onPhotoSelected,
  onSaved,
  size = "lg",
  disabled,
}: {
  user: PickerUser;
  pendingPhoto?: File | null;
  onPhotoSelected?: (file: File) => void;
  onSaved: (updated: Record<string, unknown>) => void;
  size?: "md" | "lg";
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Object URL for the not-yet-saved photo, revoked when it changes.
  useEffect(() => {
    if (!pendingPhoto) return setPreviewUrl(null);
    const url = URL.createObjectURL(pendingPhoto);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingPhoto]);

  const box = size === "lg" ? "h-28 w-28" : "h-16 w-16";
  return (
    <div className={cn("relative shrink-0", box)}>
      {previewUrl ? (
        <span
          className={cn("block overflow-hidden rounded-full ring-2 ring-white shadow-card", box)}
        >
          <img
            src={previewUrl}
            alt="New profile photo (not saved yet)"
            className="h-full w-full object-cover"
          />
        </span>
      ) : (
        <UserAvatar user={user} className={cn(box, "ring-4 shadow-card")} eager />
      )}
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={cn(
          "absolute grid place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_rgb(112_71_245/0.9)] ring-2 ring-background transition hover:bg-[#6239ee] active:scale-95 disabled:opacity-60",
          size === "lg" ? "bottom-0.5 right-0.5 h-9 w-9" : "-bottom-0.5 -right-0.5 h-7 w-7",
        )}
        aria-label="Change avatar"
      >
        <Camera className={size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5"} />
      </button>
      <AvatarGalleryDialog
        open={open}
        onOpenChange={setOpen}
        user={user}
        onSaved={onSaved}
        onPhotoSelected={onPhotoSelected}
      />
    </div>
  );
}

export function AvatarGalleryDialog({
  open,
  onOpenChange,
  user,
  onSaved,
  onPhotoSelected,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: PickerUser;
  onSaved: (updated: Record<string, unknown>) => void;
  onPhotoSelected?: (file: File) => void;
}) {
  const own: Gender = isGender(user.gender) ? user.gender : "unspecified";
  const current = resolveAvatar(user);
  const hasPhoto = !!user.profilePicture;
  const [tab, setTab] = useState<Gender>(own);
  const [selected, setSelected] = useState(current);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Start from the user's own collection and current avatar each time it opens.
  useEffect(() => {
    if (open) {
      setTab(own);
      setSelected(current);
    }
  }, [open, own, current]);

  // Own collection first, then neutral, then the other one.
  const tabs: Gender[] = [
    own,
    ...(["unspecified", "male", "female"] as Gender[]).filter((g) => g !== own),
  ];
  const unchanged = selected === current && !hasPhoto;

  const save = async () => {
    setSaving(true);
    try {
      const res = await userService.updateMe({ avatar: selected });
      const updated = unwrapItem<Record<string, unknown>>(res) ?? {};
      updateStoredUser({
        avatar: (updated.avatar as string) ?? selected,
        profilePicture: (updated.profilePicture as string) ?? "",
      });
      onSaved(updated);
      toast.success("Avatar updated");
      onOpenChange(false);
    } catch (err) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
      toast.error(message ?? "Could not update your avatar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogHeader className="border-b border-border px-5 pb-4 pt-5 text-left sm:px-6">
          <div className="flex items-center gap-3.5">
            <span className="relative">
              <img
                src={avatarUrl(selected)}
                alt=""
                width={56}
                height={56}
                className="h-14 w-14 rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#efe9ff_45%,#dfe7ff_100%)] ring-2 ring-white shadow-card"
              />
            </span>
            <span className="min-w-0">
              <DialogTitle className="font-display text-lg">Choose your avatar</DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px]">
                Shown on your profile, dashboard and everywhere you appear on Testopy.
              </DialogDescription>
            </span>
          </div>
        </DialogHeader>

        <div className="overflow-y-auto px-5 py-4 sm:px-6">
          <div
            role="tablist"
            aria-label="Avatar collections"
            className="mb-4 inline-flex rounded-xl bg-muted p-1"
          >
            {tabs.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={tab === g}
                onClick={() => setTab(g)}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition",
                  tab === g
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {COLLECTION_LABEL[g]}
                {g === own && own !== "unspecified" && (
                  <span className="sr-only"> (your collection)</span>
                )}
              </button>
            ))}
          </div>

          <div
            role="radiogroup"
            aria-label={`${COLLECTION_LABEL[tab]} avatars`}
            className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 sm:gap-3"
          >
            {AVATARS[tab].map((id) => {
              const active = selected === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={AVATAR_LABELS[id]}
                  title={AVATAR_LABELS[id]}
                  onClick={() => setSelected(id)}
                  className={cn(
                    "group relative aspect-square rounded-full p-[3px] outline-none transition focus-visible:ring-4 focus-visible:ring-primary/25",
                    active
                      ? "bg-linear-to-br from-primary via-brand-lilac to-[#2563eb]"
                      : "bg-transparent hover:bg-[#e9e3ff]",
                  )}
                >
                  <img
                    src={avatarUrl(id)}
                    alt=""
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#efe9ff_45%,#dfe7ff_100%)] ring-2 ring-white transition-transform duration-200 group-hover:scale-[1.04]"
                  />
                  {active && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-white ring-2 ring-card">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {hasPhoto && (
            <p className="mt-4 rounded-xl bg-primary-soft px-3.5 py-2.5 text-[12.5px] text-[#4b3aa8]">
              You're using an uploaded photo. Choosing an avatar replaces it.
            </p>
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-2 border-t border-border px-5 py-3.5 sm:justify-between sm:px-6">
          {onPhotoSelected ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    onPhotoSelected(file);
                    onOpenChange(false);
                    toast("Photo added — press Save Changes to keep it");
                  }
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fileRef.current?.click()}
                disabled={saving}
              >
                <Upload className="h-4 w-4" /> Upload photo
              </Button>
            </>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="button" onClick={save} disabled={saving || unchanged}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Use this avatar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
