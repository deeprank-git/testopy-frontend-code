import { useEffect, useRef, useState } from "react";
import { Camera, Check, Upload } from "lucide-react";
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
import { UploadInfo } from "@/components/site/UploadInfo";
import { AVATARS, AVATAR_LABELS, avatarUrl, resolveAvatar, type AvatarUser } from "@/lib/avatars";

type PickerUser = AvatarUser & { name?: string | null; profilePicture?: string | null };

const AVATAR_NAME: Record<string, string> = { m00: "Male", f00: "Female" };

/**
 * The avatar on a profile page with its camera button. The button opens the
 * gallery. Nothing is saved from here: a chosen avatar (`pendingAvatar`) or
 * uploaded photo (`pendingPhoto`) is only previewed until the page's own
 * Save Changes button sends it (PUT /users/me). Choosing one clears the
 * other, so the page holds at most one pending change.
 */
export function ProfileAvatar({
  user,
  pendingPhoto,
  onPhotoSelected,
  pendingAvatar,
  onAvatarSelected,
  size = "lg",
  disabled,
}: {
  user: PickerUser;
  pendingPhoto?: File | null;
  onPhotoSelected?: (file: File) => void;
  pendingAvatar?: string | null;
  onAvatarSelected: (id: string) => void;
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

  // What the account will look like once saved.
  const shown: PickerUser = pendingAvatar
    ? { ...user, avatar: pendingAvatar, profilePicture: "" }
    : user;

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
        <UserAvatar user={shown} className={cn(box, "ring-4 shadow-card")} eager />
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
        current={resolveAvatar(shown)}
        hasPhoto={!!pendingPhoto || !!shown.profilePicture}
        onAvatarSelected={onAvatarSelected}
        onPhotoSelected={onPhotoSelected}
      />
    </div>
  );
}

export function AvatarGalleryDialog({
  open,
  onOpenChange,
  current,
  hasPhoto,
  onAvatarSelected,
  onPhotoSelected,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The avatar shown now (saved or pending). */
  current: string;
  /** An uploaded photo (saved or pending) is shown instead of the avatar. */
  hasPhoto: boolean;
  onAvatarSelected: (id: string) => void;
  onPhotoSelected?: (file: File) => void;
}) {
  const [selected, setSelected] = useState(current);
  const fileRef = useRef<HTMLInputElement>(null);

  // Start from the current avatar each time it opens.
  useEffect(() => {
    if (open) setSelected(current);
  }, [open, current]);

  const unchanged = selected === current && !hasPhoto;

  const choose = () => {
    onAvatarSelected(selected);
    onOpenChange(false);
    toast("Avatar selected — press Save Changes to keep it");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            role="radiogroup"
            aria-label="Avatars"
            className="mx-auto grid max-w-[320px] grid-cols-2 gap-6 py-2"
          >
            {AVATARS.map((id) => {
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
                  className="group flex flex-col items-center gap-2 rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  <span
                    className={cn(
                      "relative block aspect-square w-full rounded-full p-1 transition",
                      active
                        ? "bg-linear-to-br from-primary via-brand-lilac to-[#2563eb]"
                        : "bg-transparent group-hover:bg-[#e9e3ff]",
                    )}
                  >
                    <img
                      src={avatarUrl(id)}
                      alt=""
                      width={192}
                      height={192}
                      decoding="async"
                      draggable={false}
                      className="h-full w-full rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#efe9ff_45%,#dfe7ff_100%)] ring-2 ring-white transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    {active && (
                      <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-primary text-white ring-2 ring-card">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-[13px] font-medium",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {AVATAR_NAME[id]}
                  </span>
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
              <span className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4" /> Upload photo
                </Button>
                <UploadInfo spec="profilePhoto" />
              </span>
            </>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={choose} disabled={unchanged}>
              Use this avatar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
