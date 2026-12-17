import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import { resolveMediaUrl } from "@/services/mediaService";

const DEFAULT_LOGO = "/docs/testopy-logo.png";

export function Logo({
  size = "h-9",
  boxClassName,
  to = "/",
}: {
  /** Tailwind height utility for the logo image — sized per call site to fit its container. */
  size?: string;
  /** Extra classes for the bordered box (e.g. padding so a taller logo isn't cramped against the border). */
  boxClassName?: string;
  /** Where the logo links to. Public pages use "/"; in-app contexts (sidebar) should
      link straight to "/dashboard" to skip the "/" -> "/dashboard" redirect. */
  to?: "/" | "/dashboard" | "/admin-dashboard";
}) {
  // Admin Settings → Logo URL replaces the built-in logo once it's set.
  const { data } = useQuery({ queryKey: ["site-settings"], queryFn: getSettings, staleTime: 5 * 60 * 1000 });
  const custom = unwrapItem<{ logo?: string }>(data)?.logo?.trim();
  // Files uploaded to the API are served from its /uploads; any other URL is used as is.
  const src = !custom ? DEFAULT_LOGO : custom.includes("/uploads/") ? resolveMediaUrl(custom) : custom;
  return (
    <Link
      to={to}
      className={cn("flex items-center justify-center group", boxClassName)}
    >
      <img
        src={src}
        alt="Testopy"
        className={cn(size, "w-auto object-contain")}
        onError={(e) => {
          // A broken custom logo URL falls back to the built-in one.
          if (!e.currentTarget.src.endsWith(DEFAULT_LOGO)) e.currentTarget.src = DEFAULT_LOGO;
        }}
      />
    </Link>
  );
}
