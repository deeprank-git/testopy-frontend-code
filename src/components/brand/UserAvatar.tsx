import { useState } from "react";
import { cn } from "@/lib/utils";
import { avatarUrl, resolveAvatar, type AvatarUser } from "@/lib/avatars";
import { resolveMediaUrl } from "@/services/mediaService";

/**
 * The user's picture, everywhere it appears: their uploaded photo if they
 * have one, otherwise their illustrated avatar (saved, or a stable default
 * for their gender). Circular, on a soft lavender-to-blue disc. The box has a
 * fixed size from `className`, so the page never shifts while it loads.
 */
export function UserAvatar({
  user,
  className,
  ring = true,
  eager,
}: {
  user: (AvatarUser & { name?: string | null; profilePicture?: string | null }) | null | undefined;
  /** Size utilities, e.g. "h-8 w-8". */
  className?: string;
  ring?: boolean;
  eager?: boolean;
}) {
  // Remember which URL failed, not just that one did: a newly uploaded photo
  // has a new URL and must get its own chance to load without a refresh.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = user?.profilePicture ? resolveMediaUrl(user.profilePicture) : null;
  const photo = url && url !== failedUrl ? url : null;
  const avatar = resolveAvatar(user);
  const label = user?.name ? `${user.name}'s profile picture` : "Profile picture";

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#efe9ff_45%,#dfe7ff_100%)]",
        ring && "ring-2 ring-white shadow-[0_2px_8px_-2px_rgb(76_45_180/0.35)]",
        className,
      )}
    >
      {photo ? (
        <img
          src={photo}
          alt={label}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(photo)}
          className="h-full w-full object-cover"
        />
      ) : (
        <img
          src={avatarUrl(avatar)}
          alt={label}
          width={192}
          height={192}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="h-full w-full object-contain"
        />
      )}
    </span>
  );
}
