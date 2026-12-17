import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UPLOAD_SPECS, type UploadSpecKey } from "@/lib/upload-specs";

/**
 * ⓘ button next to an upload field. Click (or tap) shows the recommended
 * shape, size, format and file size for that image (lib/upload-specs.ts).
 */
export function UploadInfo({ spec }: { spec: UploadSpecKey }) {
  const s = UPLOAD_SPECS[spec];
  const rows: [string, string][] = [
    ["Shape", s.shape],
    ["Size", s.size],
    ["Format", s.format],
    ["File size", s.fileSize],
  ];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${s.title}: recommended size and format`}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 text-sm">
        <p className="mb-2 font-semibold">{s.title}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {s.tips.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 border-t border-border pt-3 pl-4 text-[13px] text-muted-foreground">
            {s.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
