// Admin Settings → Maintenance Mode. While it's on the API refuses everyone
// but admins (503), so the site shows a maintenance screen instead, except:
// - to admins, who get a banner and keep using the site;
// - on the sign-in page, so an admin can still log in;
// - on the admin dashboard, which only admins can open anyway.

export const MAINTENANCE_EVENT = "gp-maintenance";

const OPEN_PREFIXES = ["/auth", "/admin-dashboard"];

export function shouldShowMaintenance({
  on,
  role,
  pathname,
}: {
  on: boolean;
  role: string | null | undefined;
  pathname: string;
}): boolean {
  if (!on || role === "admin") return false;
  return !OPEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** True for the API's maintenance answer: 503 with `maintenance: true`. */
export function isMaintenanceResponse(status: number | undefined, body: unknown): boolean {
  return status === 503 && !!(body as { maintenance?: boolean } | null)?.maintenance;
}
