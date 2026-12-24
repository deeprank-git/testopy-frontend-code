import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/PageHeader";
import { ErrorState } from "@/components/admin/EmptyState";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { unwrapItem } from "@/lib/api-unwrap";
import * as settingService from "@/services/settingService";
import * as mediaService from "@/services/mediaService";
import { Upload } from "lucide-react";
import { UploadInfo } from "@/components/site/UploadInfo";

export const Route = createFileRoute("/admin-dashboard/settings")({
  component: SettingsPage,
});

// socialLinks is a schema-less object on the backend his fixed set of
// platform keys is an assumption about which ones matter, easy to extend.
// whatsapp / telegram also feed the floating "Join Our Groups" chat button.
const SOCIAL_PLATFORMS = [
  "whatsapp",
  "telegram",
  "facebook",
  "twitter",
  "instagram",
  "youtube",
  "linkedin",
] as const;

const SOCIAL_PLACEHOLDERS: Partial<Record<(typeof SOCIAL_PLATFORMS)[number], string>> = {
  whatsapp: "https://whatsapp.com/channel/...",
  telegram: "https://t.me/...",
};

type FormState = {
  siteName: string;
  logo: string;
  contactEmail: string;
  maintenanceMode: boolean;
  socialLinks: Record<string, string>;
};

const emptyForm: FormState = {
  siteName: "",
  logo: "",
  contactEmail: "",
  maintenanceMode: false,
  socialLinks: {},
};

function SettingsPage() {
  useBreadcrumbs([{ label: "Settings" }]);
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  // A failed load must not leave an empty form that Save would write back
  // over the real values.
  const [loadFailed, setLoadFailed] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Uploads the picked image and puts its URL in the Logo field (the Media
  // page is no longer in the menu, so the logo is uploaded from here).
  const logoMut = useMutation({
    mutationFn: (file: File) => mediaService.uploadMedia(file),
    onSuccess: (res) => {
      const url = unwrapItem<{ url?: string }>(res)?.url;
      if (!url) return toast.error("Upload finished but no image URL came back");
      setForm((f) => ({ ...f, logo: url }));
      toast.success("Logo uploaded - click Save Settings to use it");
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? "Logo upload failed"),
  });

  const load = () => {
    setLoading(true);
    setLoadFailed(false);
    settingService
      .getSettings()
      .then((res) => {
        const data = unwrapItem<any>(res);
        if (data) {
          setForm({
            siteName: data.siteName ?? "",
            logo: data.logo ?? "",
            contactEmail: data.contactEmail ?? "",
            maintenanceMode: !!data.maintenanceMode,
            socialLinks: data.socialLinks ?? {},
          });
        }
      })
      .catch(() => {
        setLoadFailed(true);
        toast.error("Could not load settings");
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const saveMut = useMutation({
    mutationFn: () => settingService.updateSettings(form),
    onSuccess: () => {
      toast.success("Settings updated");
      qc.invalidateQueries({ queryKey: ["settings"] });
      // The site's "Join Our Groups" chat button reads these links.
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? "Could not save settings"),
  });

  if (loadFailed) {
    return (
      <div>
        <PageHeader title="Settings" />
        <ErrorState what="settings" onRetry={load} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-24" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Settings" />
      {/* Wide screens: general settings beside the social links */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <Card className="space-y-4 p-6 shadow-sm">
          {/*
          Hidden: the name "Testopy" is built into the pages and their search
          titles, so changing it here would only rename part of the site.
        <div><Label>Site Name</Label><Input value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} disabled={loading} /></div>
        */}
          <div>
            <div className="flex items-center gap-1">
              <Label>Logo URL</Label>
              <UploadInfo spec="siteLogo" />
            </div>
            <div className="mt-1 flex items-center gap-2">
              {form.logo && (
                <img
                  src={
                    form.logo.includes("/uploads/")
                      ? mediaService.resolveMediaUrl(form.logo)
                      : form.logo
                  }
                  alt=""
                  className="h-10 w-auto max-w-[120px] shrink-0 rounded-md border border-border bg-white object-contain p-1"
                />
              )}
              <Input
                value={form.logo}
                onChange={(e) => setForm({ ...form, logo: e.target.value })}
                disabled={loading}
                placeholder="Leave empty to use the built-in logo"
              />
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) logoMut.mutate(f);
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => logoInputRef.current?.click()}
                disabled={loading || logoMut.isPending}
              >
                <Upload className="mr-1.5 h-4 w-4" /> {logoMut.isPending ? "Uploading…" : "Upload"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Replaces the logo across the site. Upload an image or paste an image URL.
            </p>
          </div>
          <div>
            <Label>Contact Email</Label>
            <Input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="flex items-center justify-between border border-border rounded-md px-4 py-3">
            <div>
              <Label>Maintenance Mode</Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Visitors and students see a maintenance screen and can't use the site. Admins can
                still sign in and use everything.
              </p>
            </div>
            <Switch
              checked={form.maintenanceMode}
              onCheckedChange={(v) => setForm({ ...form, maintenanceMode: v })}
              disabled={loading}
            />
          </div>
        </Card>

        <Card className="p-6 shadow-sm">
          <Label className="mb-2 block">Social Links</Label>
          <div className="space-y-2">
            {SOCIAL_PLATFORMS.map((platform) => (
              <div key={platform} className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-20 capitalize">{platform}</span>
                <Input
                  value={form.socialLinks[platform] ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      socialLinks: { ...form.socialLinks, [platform]: e.target.value },
                    })
                  }
                  placeholder={SOCIAL_PLACEHOLDERS[platform] ?? `https://${platform}.com/...`}
                  disabled={loading}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 flex gap-2">
        <Button onClick={() => saveMut.mutate()} disabled={loading || saveMut.isPending}>
          {saveMut.isPending ? "Saving…" : "Save Settings"}
        </Button>
        <Button variant="outline" onClick={load} disabled={loading}>
          Reset
        </Button>
      </div>
    </div>
  );
}
