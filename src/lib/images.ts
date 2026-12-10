export const isSupabaseStorageUrl = (src: string) => /^https:\/\/[^/]+\.supabase\.co\//.test(src);

/** CMS images next/image can resize: local files and Supabase Storage (URL-fallback hosts aren't configured), except SVG and ICO. */
export const isOptimisableCmsImage = (src: string) =>
  (src.startsWith("/") || isSupabaseStorageUrl(src)) && !src.endsWith(".svg") && !src.endsWith(".ico");
