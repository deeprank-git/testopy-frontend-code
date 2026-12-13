import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireLogin } from "@/lib/require-login";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: ({ location }) => requireLogin(location.href),
  component: () => <Outlet />,
});
