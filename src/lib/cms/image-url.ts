// CMS image fields hold one of: an uploaded file ("/uploads/…", served by the
// API), a file shipped with the site ("/images/…", served by the frontend),
// or a full https link. Only uploads go through the API's media origin.
import { resolveMediaUrl } from "@/services/mediaService";

export function cmsImageUrl(value: string): string {
  if (!value) return value;
  return value.startsWith("/uploads/") ? resolveMediaUrl(value) : value;
}
