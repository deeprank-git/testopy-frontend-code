// One scalar CMS field in the admin editor. Text fields start empty with the
// built-in default as the placeholder (empty = use the default); the ↺ button
// puts a field back to its default.
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { RichText } from "@/components/site/RichText";
import { ImageField } from "@/components/admin/ImageField";
import { unwrapItem } from "@/lib/api-unwrap";
import { apiError } from "@/lib/admin/ui-helpers";
import { cmsImageUrl } from "@/lib/cms/image-url";
import type { ScalarField } from "@/lib/cms/types";
import * as mediaService from "@/services/mediaService";

export function FieldInput({
  id,
  field,
  value,
  onChange,
}: {
  /** Unique DOM id for the input (label target). */
  id: string;
  field: ScalarField;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
}) {
  const isBool = field.type === "bool";
  // Bools and selects always hold a value; "changed" means "not the default".
  const hasValue = isBool || field.type === "select";
  // Text equal to the default (e.g. a fixed list row's built-in text) isn't a change.
  const changed = hasValue ? value !== field.default : value !== "" && value !== field.default;
  const resetTo = () => onChange(hasValue ? field.default : "");
  const text = typeof value === "string" ? value : "";

  return (
    <div className="space-y-1.5">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <Label htmlFor={id}>{field.label}</Label>
        {changed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            aria-label={`Reset ${field.label} to default`}
            title="Reset to default"
            onClick={resetTo}
          >
            <RotateCcw className="size-3.5" />
          </Button>
        )}
      </div>

      {field.type === "bool" ? (
        <Switch id={id} checked={value === true} onCheckedChange={(v) => onChange(v)} />
      ) : field.type === "select" ? (
        <Select value={text || field.default} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.type === "richText" ? (
        !text && field.default ? (
          // Empty = the built-in text. An editor can't show that as a
          // placeholder, so show it here, with a button to edit a copy.
          <div className="rounded-md border border-dashed border-input p-3">
            <RichText html={field.default} className="rich-content text-sm opacity-80" />
            <Button
              id={id}
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => onChange(field.default)}
            >
              Edit this text
            </Button>
          </div>
        ) : (
          <RichTextEditor id={id} value={text} onChange={(html) => onChange(html)} />
        )
      ) : field.type === "longText" ? (
        <Textarea
          id={id}
          rows={3}
          value={text}
          maxLength={field.maxLength}
          placeholder={field.default}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === "image" ? (
        <ImageInput id={id} value={text} placeholder={field.default} onChange={onChange} />
      ) : (
        <Input
          id={id}
          type={field.type === "date" ? "date" : "text"}
          value={text}
          maxLength={field.maxLength}
          placeholder={field.default}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {(field.help || (field.maxLength && !hasValue)) && (
        <p className="flex justify-between gap-2 text-xs text-muted-foreground">
          <span>{field.help}</span>
          {field.maxLength && !hasValue && (
            <span>
              {text.length}/{field.maxLength}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/** Image link: upload a file (stored as its /uploads path) or paste a link. */
function ImageInput({
  id,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState<File | null>(null);
  const shown = value || placeholder;

  const upload = async (file: File | null) => {
    if (!file) return;
    setUploading(file);
    try {
      const url = unwrapItem<{ url?: string }>(await mediaService.uploadMedia(file))?.url;
      if (url) onChange(url);
      else toast.error("Upload finished but no image link came back");
    } catch (e) {
      toast.error(apiError(e, "Image upload failed"));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="space-y-2">
      <ImageField
        currentUrl={shown || undefined}
        file={uploading}
        onFileChange={upload}
        resolveUrl={cmsImageUrl}
        onRemovedChange={value ? () => onChange("") : undefined}
      />
      <Input
        id={id}
        value={value}
        placeholder={placeholder || "Paste an image link, or upload one"}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
