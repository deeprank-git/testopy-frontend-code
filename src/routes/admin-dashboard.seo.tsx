import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImageOff, Upload, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/admin/PageHeader";
import { ErrorState } from "@/components/admin/EmptyState";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { UploadInfo } from "@/components/site/UploadInfo";
import { unwrapItem } from "@/lib/api-unwrap";
import { SITE_ORIGIN } from "@/lib/page-meta";
import { shareImageUrl, siteSettingsQuery } from "@/lib/site-seo";
import * as settingService from "@/services/settingService";
import * as mediaService from "@/services/mediaService";

export const Route = createFileRoute("/admin-dashboard/seo")({
  component: SeoPage,
});

// Shown when a field is left empty (the texts in __root.tsx / index.tsx).
const DEFAULT_TITLE = "Testopy — Your Journey to a Government Job Starts Here";
const DEFAULT_DESCRIPTION =
  "Free mock tests, previous year papers, current affairs and exam alerts for SSC, Banking, Railways, UPSC and more.";

// public/og-image.png, used when no share image is set.
const DEFAULT_SHARE_IMAGE = "/og-image.png";

// What search results show before cutting the text off; past it, a warning only.
const TITLE_HINT = 60;
const DESCRIPTION_HINT = 160;
// Hard limits, same as the backend.
const TITLE_MAX = 200;
const DESCRIPTION_MAX = 500;
const IMAGE_MAX = 1000;

type Form = { metaTitle: string; metaDescription: string; ogImage: string };

function Counter({ length, hint }: { length: number; hint: number }) {
  const over = length > hint;
  return (
    <span className={over ? "text-amber-600" : "text-muted-foreground"}>
      {length}/{hint}
      {over && " — may be cut off in search results"}
    </span>
  );
}

function SeoPage() {
  useBreadcrumbs([{ label: "SEO" }]);
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({ ...siteSettingsQuery, staleTime: 0 });
  const [form, setForm] = useState<Form>({ metaTitle: "", metaDescription: "", ogImage: "" });
  const imageInputRef = useRef<HTMLInputElement>(null);
  // The picked image failed to load (broken link): show a placeholder.
  const [imageBroken, setImageBroken] = useState(false);

  const saved = unwrapItem<{ seo?: Partial<Form> }>(data)?.seo;
  const reset = () =>
    setForm({
      metaTitle: saved?.metaTitle ?? "",
      metaDescription: saved?.metaDescription ?? "",
      ogImage: saved?.ogImage ?? "",
    });
  // Fill the form once the settings arrive (and again after Reset/refetch).
  useEffect(reset, [saved?.metaTitle, saved?.metaDescription, saved?.ogImage]);
  useEffect(() => setImageBroken(false), [form.ogImage]);

  const uploadMut = useMutation({
    mutationFn: (file: File) => mediaService.uploadMedia(file),
    onSuccess: (res) => {
      const url = unwrapItem<{ url?: string }>(res)?.url;
      if (!url) return toast.error("Upload finished but no image URL came back");
      setForm((f) => ({ ...f, ogImage: url }));
      toast.success("Image uploaded — click Save to use it");
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Image upload failed"),
  });

  const saveMut = useMutation({
    mutationFn: () => settingService.updateSettings({ seo: form }),
    onSuccess: () => {
      toast.success("SEO settings saved");
      qc.invalidateQueries({ queryKey: siteSettingsQuery.queryKey });
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Could not save SEO settings"),
  });

  if (isError) {
    return (
      <div className="max-w-2xl">
        <PageHeader title="SEO" />
        <ErrorState what="SEO settings" onRetry={() => refetch()} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl space-y-4">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const previewTitle = form.metaTitle.trim() || DEFAULT_TITLE;
  const previewDescription = form.metaDescription.trim() || DEFAULT_DESCRIPTION;
  const imageSet = form.ogImage.trim() !== "";
  const imageUrl = shareImageUrl(form.ogImage);
  // Typed or pasted, but not something sharing apps can show.
  const imageInvalid = imageSet && !imageUrl;
  const previewImage = imageSet ? imageUrl : DEFAULT_SHARE_IMAGE;

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="SEO"
        description="The site's title, description and share image in search results and link previews. Used by the home page and by every page that doesn't set its own."
      />
      <Card className="space-y-5 p-6 shadow-sm">
        <div className="space-y-1">
          <Label htmlFor="seo-title">Meta title</Label>
          <Input
            id="seo-title"
            value={form.metaTitle}
            maxLength={TITLE_MAX}
            placeholder={DEFAULT_TITLE}
            onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
          />
          <p className="flex justify-between text-xs">
            <span className="text-muted-foreground">Leave empty to use the built-in title.</span>
            <Counter length={form.metaTitle.trim().length} hint={TITLE_HINT} />
          </p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="seo-description">Meta description</Label>
          <Textarea
            id="seo-description"
            rows={3}
            value={form.metaDescription}
            maxLength={DESCRIPTION_MAX}
            placeholder={DEFAULT_DESCRIPTION}
            onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
          />
          <p className="flex justify-between text-xs">
            <span className="text-muted-foreground">
              Leave empty to use the built-in description.
            </span>
            <Counter length={form.metaDescription.trim().length} hint={DESCRIPTION_HINT} />
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <Label htmlFor="seo-image">Share image</Label>
            <UploadInfo spec="shareImage" />
          </div>
          <div className="flex items-center gap-2">
            <Input
              id="seo-image"
              value={form.ogImage}
              maxLength={IMAGE_MAX}
              placeholder="Leave empty to use the built-in image"
              aria-invalid={imageInvalid}
              onChange={(e) => setForm({ ...form, ogImage: e.target.value })}
            />
            {imageSet && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove share image"
                onClick={() => setForm({ ...form, ogImage: "" })}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) uploadMut.mutate(f);
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => imageInputRef.current?.click()}
              disabled={uploadMut.isPending}
            >
              <Upload className="mr-1.5 h-4 w-4" /> {uploadMut.isPending ? "Uploading…" : "Upload"}
            </Button>
          </div>
          <p className={`text-xs ${imageInvalid ? "text-destructive" : "text-muted-foreground"}`}>
            {imageInvalid
              ? "Use a PNG, JPG or GIF: upload one, or paste a full link starting with https://."
              : "Shown when a link to the site is shared. 1200 × 630 px PNG or JPG works best."}
          </p>
        </div>

        <div className="rounded-md border border-border p-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Search result preview
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {SITE_ORIGIN.replace("https://", "")}
          </p>
          <p className="truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{previewTitle}</p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{previewDescription}</p>
        </div>

        <div className="rounded-md border border-border p-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Link preview
          </p>
          <div className="max-w-sm overflow-hidden rounded-lg border border-border bg-muted/30">
            {previewImage && !imageBroken ? (
              <img
                src={previewImage}
                alt=""
                className="aspect-[1.91/1] w-full bg-muted object-cover"
                onError={() => setImageBroken(true)}
              />
            ) : (
              <div className="flex aspect-[1.91/1] w-full items-center justify-center bg-muted text-muted-foreground">
                <ImageOff className="h-6 w-6" />
              </div>
            )}
            <div className="space-y-0.5 p-3">
              <p className="truncate text-xs uppercase text-muted-foreground">
                {SITE_ORIGIN.replace("https://", "")}
              </p>
              <p className="truncate text-sm font-semibold">{previewTitle}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{previewDescription}</p>
            </div>
          </div>
          {imageBroken && (
            <p className="mt-2 text-xs text-destructive">This image couldn't be loaded.</p>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <Button
            onClick={() => saveMut.mutate()}
            disabled={saveMut.isPending || uploadMut.isPending || imageInvalid}
          >
            {saveMut.isPending ? "Saving…" : "Save"}
          </Button>
          <Button variant="outline" onClick={reset} disabled={saveMut.isPending}>
            Reset
          </Button>
        </div>
      </Card>
    </div>
  );
}
