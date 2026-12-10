import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { CalendarDays, Download, Eye, Globe, Star, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PdfThumbnail } from "@/components/site/pdfs/PdfThumbnail";
import { formatCount, type PdfItem } from "@/lib/pdfs";
import { pdfDownloadUrl } from "@/services/pdfService";

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex max-w-[9.5rem] items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

export function PdfCard({ pdf }: { pdf: PdfItem }) {
  const categoryName = pdf.category?.name;

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-md">
      <Link to="/pdfs/$slug" params={{ slug: pdf.slug }} className="relative block">
        <PdfThumbnail
          thumbnail={pdf.thumbnail}
          title={pdf.title}
          categoryName={categoryName}
          className="aspect-[16/10] w-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {pdf.isFeatured && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            <Star className="h-3 w-3" /> Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link
          to="/pdfs/$slug"
          params={{ slug: pdf.slug }}
          className="line-clamp-2 font-semibold leading-snug hover:text-primary"
          title={pdf.title}
        >
          {pdf.title}
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {categoryName && (
            <Chip className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              <Tag className="h-3 w-3 shrink-0" />
              <span className="truncate">{categoryName}</span>
            </Chip>
          )}
          {pdf.subCategory && (
            <Chip className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Tag className="h-3 w-3 shrink-0" />
              <span className="truncate">{pdf.subCategory}</span>
            </Chip>
          )}
          <Chip className="bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
            <Globe className="h-3 w-3 shrink-0" />
            {pdf.language}
          </Chip>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Download className="h-3.5 w-3.5" />
            {formatCount(pdf.downloads)}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            {format(new Date(pdf.createdAt), "MMM d, yyyy")}
          </span>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" size="sm" asChild>
            <Link to="/pdfs/$slug" params={{ slug: pdf.slug }}>
              <Eye className="mr-1 h-4 w-4" /> View
            </Link>
          </Button>
          <Button size="sm" asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
            <a href={pdfDownloadUrl(pdf.slug)}>
              <Download className="mr-1 h-4 w-4" /> Download
            </a>
          </Button>
        </div>
      </div>
    </Card>
  );
}
