// The email sections for CMS → Emails, from the backend (they only change
// with a deploy, so they're fetched once per visit).
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { emailSectionDefs } from "@/lib/cms/email-sections";
import { adminGetEmailSections } from "@/services/contentService";

export function useEmailSections() {
  const q = useQuery({
    queryKey: ["admin-email-sections"],
    queryFn: adminGetEmailSections,
    staleTime: Infinity,
  });
  const sections = useMemo(() => emailSectionDefs(q.data?.data), [q.data]);
  return { ...q, sections };
}
