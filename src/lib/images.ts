export const isSupabaseStorageUrl = (src: string) => /^https:\/\/[^/]+\.supabase\.co\//.test(src);

/** Library files next/image can resize: Supabase Storage, except SVG and ICO. */
export const isOptimisableMedia = (src: string) => isSupabaseStorageUrl(src) && !src.endsWith(".svg") && !src.endsWith(".ico");

/** CMS images next/image can resize: local files and Supabase Storage (URL-fallback hosts aren't configured), except SVG. */
export const isOptimisableCmsImage = (src: string) => (src.startsWith("/") || isSupabaseStorageUrl(src)) && !src.endsWith(".svg");
