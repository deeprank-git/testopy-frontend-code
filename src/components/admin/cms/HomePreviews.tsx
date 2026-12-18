// Preview helpers for the home-page sections (see previews.tsx).
import type { ReactNode } from "react";
import { FileText, Keyboard, Newspaper, NotebookPen, ScrollText } from "lucide-react";
import {
  ExploreCard,
  HomeSection,
  StudyMaterialSampleCard,
} from "@/components/site/home/HomeCards";
import type { homeSections } from "@/lib/cms/sections/home";
import { fillToken } from "@/lib/cms/template";
import type { SectionContent } from "@/lib/cms/types";

/** Says why a switched-off block shows nothing, instead of a blank preview. */
export function OffWhenHidden({ show, children }: { show: boolean; children: ReactNode }) {
  if (show) return children;
  return (
    <p className="py-10 text-center text-sm text-muted-foreground">
      Hidden on the site. Turn on "Show on the home page" to see it here.
    </p>
  );
}

/**
 * The home rows' headings and "Explore all" cards. The real rows also hold
 * live tests and articles, which the preview leaves out.
 */
export function HomeSectionsPreview({
  content: t,
}: {
  content: SectionContent<typeof homeSections>;
}) {
  const rows = [
    { k: "mocks", to: "/dashboard/mock-tests", icon: NotebookPen },
    { k: "typing", to: "/typing-test", icon: Keyboard },
    { k: "study", to: "/study-material", icon: FileText },
    { k: "currentAffairs", to: "/current-affairs", icon: Newspaper },
    { k: "papers", to: "/dashboard/previous-year-papers", icon: ScrollText },
  ] as const;
  return (
    <div className="space-y-2 pt-6">
      <HomeSection title={t.examsTitle} description={t.examsSubtitle}>
        <p className="text-sm text-muted-foreground">
          Exam tiles · button “{t.examsViewAll}” · last tile “
          {fillToken(t.examsExploreAll, "count", "120")}”
        </p>
      </HomeSection>
      {rows.map(({ k, to, icon }) => (
        <HomeSection
          key={k}
          title={t[`${k}Title`]}
          description={t[`${k}Subtitle`]}
          link={{ to, label: t.viewAll }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {k === "study" && (
              <StudyMaterialSampleCard
                title={t.studySampleTitle}
                text={t.studySampleText}
                button={t.studySampleButton}
              />
            )}
            <ExploreCard
              viewAll={t.viewAll}
              explore={{
                to,
                icon,
                title: t[`${k}ExploreTitle`],
                subtitle: t[`${k}ExploreSubtitle`],
              }}
            />
          </div>
        </HomeSection>
      ))}
    </div>
  );
}
