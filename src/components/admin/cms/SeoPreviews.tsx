// Preview for CMS → SEO sections (see previews.tsx): the page in search
// results and as a shared link. These pages use the site's share image (SEO
// screen), or public/og-image.png when none is set.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LinkPreview, SearchResultPreview } from "@/components/admin/SeoPreview";
import { SEO_PATHS } from "@/lib/cms/sections/seo";
import { siteSeo, siteSettingsQuery } from "@/lib/site-seo";

export function SeoSectionPreview({
  sectionKey,
  content,
}: {
  sectionKey: string;
  content: { title: string; description: string };
}) {
  const { data } = useQuery(siteSettingsQuery);
  const image = siteSeo(data).image ?? "/og-image.png";
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <SearchResultPreview
        title={content.title}
        description={content.description}
        path={SEO_PATHS[sectionKey]}
      />
      <LinkPreview
        title={content.title}
        description={content.description}
        image={image}
        imageBroken={broken === image}
        onImageError={() => setBroken(image)}
      />
    </div>
  );
}
