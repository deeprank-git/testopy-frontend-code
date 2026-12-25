import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useImageSrc } from "@/hooks/use-image-src";

/** Icon button beside an option's text that picks (or changes) its image. */
export function OptionImageButton({
  hasImage,
  letter,
  onPick,
}: {
  hasImage: boolean;
  letter: string;
  onPick: (file: File) => void;
}) {
  const label = `${hasImage ? "Change" : "Add"} image for option ${letter}`;
  return (
    <Button type="button" variant="ghost" size="icon" asChild>
      <label className="cursor-pointer focus-within:ring-2 focus-within:ring-ring" title={label}>
        <ImagePlus className="size-4" />
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          aria-label={label}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPick(file);
            e.target.value = "";
          }}
        />
      </label>
    </Button>
  );
}

/** The option's current image with a remove button; nothing when it has none. */
export function OptionImageThumb({
  image,
  letter,
  onRemove,
}: {
  image: File | string;
  letter: string;
  onRemove: () => void;
}) {
  const src = useImageSrc(image);
  if (!image) return null;
  return (
    <div className="flex items-center gap-2">
      <img
        src={src || undefined}
        alt={`Option ${letter}`}
        className="h-16 max-w-40 rounded-md border border-border bg-white object-contain p-1"
      />
      <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
        <X className="size-4" /> Remove
      </Button>
    </div>
  );
}
