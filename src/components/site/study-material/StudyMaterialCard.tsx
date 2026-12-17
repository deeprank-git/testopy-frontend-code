import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Download, Eye, FileText, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/brand/SmartImage";
import {
  contentTypeLabel,
  formatBytes,
  formatCount,
  languageLabel,
  type PdfItem,
} from "@/lib/study-material";
import { pdfDownloadUrl } from "@/services/studyMaterialService";
import { resolveMediaUrl } from "@/services/mediaService";
import { cn } from "@/lib/utils";

// Each content type gets its own shelf colour so the library scans at a glance.
const TYPE_TONES: Record<string, { shelf: string; chip: string; cover: string }> = {
  pyq: {
    shelf: "from-[#eef3ff] to-[#e2e9ff]",
    chip: "bg-brand-blue text-white",
    cover: "from-brand-blue to-brand-violet",
  },
  mock_test: {
    shelf: "from-[#f3efff] to-[#e9e1ff]",
    chip: "bg-brand-violet text-white",
    cover: "from-brand-violet to-fuchsia-500",
  },
  practice_set: {
    shelf: "from-[#e9faf2] to-[#d9f4e7]",
    chip: "bg-brand-green text-white",
    cover: "from-brand-green to-teal-500",
  },
  notes: {
    shelf: "from-[#fff6e6] to-[#ffecc7]",
    chip: "bg-brand-amber text-ink",
    cover: "from-brand-amber to-brand-coral",
  },
  current_affairs: {
    shelf: "from-[#fff0f2] to-[#ffe0e5]",
    chip: "bg-brand-coral text-white",
    cover: "from-brand-coral to-rose-400",
  },
  syllabus: {
    shelf: "from-[#e8f8fa] to-[#d3f1f5]",
    chip: "bg-[#0ea5b7] text-white",
    cover: "from-[#0ea5b7] to-brand-blue",
  },
};
const DEFAULT_TONE = {
  shelf: "from-surface-muted to-muted",
  chip: "bg-foreground text-background",
  cover: "from-slate-600 to-slate-800",
};

export function StudyMaterialCard({ pdf }: { pdf: PdfItem }) {
  const tone = TYPE_TONES[pdf.contentType] ?? DEFAULT_TONE;
  const thumb = pdf.thumbnail ? resolveMediaUrl(pdf.thumbnail) : null;
  const meta = [
    pdf.file?.pages ? `${pdf.file.pages} pages` : null,
    pdf.file?.size ? formatBytes(pdf.file.size) : null,
  ].filter(Boolean);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_32px_-16px_rgb(112_71_245/0.35)] motion-reduce:transform-none">
      <Link
        to="/study-material/$slug"
        params={{ slug: pdf.slug }}
        className="relative block aspect-[16/9] overflow-hidden border-b border-border bg-white"
      >
        {/* The uploaded thumbnail, whole and undistorted, whatever its shape. */}
        <SmartImage
          src={thumb}
          alt={pdf.title}
          fit="contain"
          className="h-full w-full bg-white"
          imgClassName="p-4 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
          fallback={
            <div
              className={cn(
                "flex h-full w-full flex-col justify-between bg-linear-to-br p-4 text-white",
                tone.cover,
              )}
            >
              <FileText className="h-6 w-6 opacity-80" />
              <span className="font-display text-sm font-bold leading-tight line-clamp-3">
                {pdf.title}
              </span>
            </div>
          }
        />
        <span
          className={cn(
            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
            tone.chip,
          )}
        >
          {contentTypeLabel(pdf.contentType)}
        </span>
        {pdf.isFeatured && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-1 text-[10.5px] font-semibold text-white">
            <Star className="h-3 w-3 fill-brand-lime text-brand-lime" /> Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {pdf.category?.name && (
            <span className="font-semibold text-primary">{pdf.category.name}</span>
          )}
          {pdf.subCategory && <span>· {pdf.subCategory}</span>}
        </div>
        <Link
          to="/study-material/$slug"
          params={{ slug: pdf.slug }}
          className="mt-1.5 font-display text-[17px] font-bold leading-snug line-clamp-2 hover:text-primary"
          title={pdf.title}
        >
          {pdf.title}
        </Link>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
          <span className="rounded-full bg-muted px-2 py-0.5">{languageLabel(pdf.language)}</span>
          {pdf.year ? <span className="rounded-full bg-muted px-2 py-0.5">{pdf.year}</span> : null}
          {meta.map((m) => (
            <span key={m} className="rounded-full bg-muted px-2 py-0.5">
              {m}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Download className="h-3.5 w-3.5" /> {formatCount(pdf.downloads)} downloads
          </span>
          <span>{format(new Date(pdf.createdAt), "d MMM yyyy")}</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" className="rounded-full" asChild>
            <Link to="/study-material/$slug" params={{ slug: pdf.slug }}>
              <Eye className="mr-1 h-4 w-4" /> Preview
            </Link>
          </Button>
          <Button size="sm" className="rounded-full" asChild>
            <a href={pdfDownloadUrl(pdf.slug)}>
              <Download className="mr-1 h-4 w-4" /> Download
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}
