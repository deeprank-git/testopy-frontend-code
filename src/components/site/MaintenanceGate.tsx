import { useEffect, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Wrench } from "lucide-react";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import { useAuth } from "@/hooks/use-auth";
import { MAINTENANCE_EVENT, shouldShowMaintenance } from "@/lib/maintenance";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { useSiteContent } from "@/lib/cms/query";
import { systemMaintenance } from "@/lib/cms/sections/system";
import type { SectionContent } from "@/lib/cms/types";

/**
 * Admin Settings → Maintenance Mode for the whole site: visitors and students
 * get a maintenance screen, admins a banner (see lib/maintenance.ts). The
 * screen's text is admin CMS "system.maintenance"; GET /api/content stays open
 * during maintenance, so it can still load.
 */
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, loading } = useAuth();
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
    // While it's on, check every 30s so the site comes back by itself.
    refetchInterval: (query) =>
      unwrapItem<{ maintenanceMode?: boolean }>(query.state.data)?.maintenanceMode
        ? 30 * 1000
        : false,
  });
  const on = !!unwrapItem<{ maintenanceMode?: boolean }>(data)?.maintenanceMode;
  const content = useSiteContent(systemMaintenance);

  // The API answered "maintenance" (axiosClient fires this): re-read settings.
  useEffect(() => {
    const refresh = () => queryClient.invalidateQueries({ queryKey: ["site-settings"] });
    window.addEventListener(MAINTENANCE_EVENT, refresh);
    return () => window.removeEventListener(MAINTENANCE_EVENT, refresh);
  }, [queryClient]);

  if (!loading && shouldShowMaintenance({ on, role: user?.role, pathname })) {
    return <MaintenanceScreen content={content} showSignIn={!user} />;
  }

  return (
    <>
      {on && user?.role === "admin" && (
        <div className="bg-warning text-warning-foreground text-center text-sm font-medium px-4 py-2">
          Maintenance mode is on: only admins can use the site.{" "}
          <Link to="/admin-dashboard/settings" className="underline">
            Settings
          </Link>
        </div>
      )}
      {children}
    </>
  );
}

/** The screen visitors see during maintenance (also the admin CMS preview). */
export function MaintenanceScreen({
  content: c,
  showSignIn,
}: {
  content: SectionContent<typeof systemMaintenance>;
  showSignIn: boolean;
}) {
  return (
    <div className="min-h-screen grid place-items-center bg-surface-muted px-4">
      <div className="text-center max-w-md">
        <Logo size="h-10" boxClassName="mb-8" />
        <div className="mx-auto h-14 w-14 rounded-2xl bg-warning/10 grid place-items-center">
          <Wrench className="h-7 w-7 text-warning" />
        </div>
        <h1 className="font-display font-bold text-2xl mt-4">{c.title}</h1>
        <p className="text-muted-foreground mt-2">{c.text}</p>
        {showSignIn && (
          <Button asChild variant="link" className="mt-4 text-muted-foreground">
            <Link to="/auth" search={{ mode: "login" }}>
              {c.signInLabel}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
