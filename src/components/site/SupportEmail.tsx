import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";

/**
 * The site's contact address from admin Settings, as a mailto link. Falls
 * back to a link to the Contact Us page while none is set.
 */
export function SupportEmail({
  className = "font-medium text-foreground hover:underline",
}: {
  className?: string;
}) {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  const email = unwrapItem<{ contactEmail?: string }>(data)?.contactEmail?.trim();
  return email ? (
    <a href={`mailto:${email}`} className={className}>
      {email}
    </a>
  ) : (
    <Link to="/contact-us" className={className}>
      our Contact Us page
    </Link>
  );
}
