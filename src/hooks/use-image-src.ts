import { useEffect, useState } from "react";
import { resolveMediaUrl } from "@/services/mediaService";

/** An address <img> can load for a picked file or a saved upload path ("" = none). */
export function useImageSrc(image: File | string): string {
  const [fileUrl, setFileUrl] = useState("");
  useEffect(() => {
    if (typeof image === "string") {
      setFileUrl("");
      return;
    }
    const url = URL.createObjectURL(image);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  return typeof image === "string" ? image && resolveMediaUrl(image) : fileUrl;
}
