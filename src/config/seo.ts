/** Never crawled, whatever the SEO settings say. */
export const PRIVATE_PATHS = ["/admin", "/preview/", "/login", "/api/"] as const;

/** Crawlers that collect pages to train AI models. Blocking them doesn't affect Google or Bing search. */
export const AI_CRAWLERS = [
  "GPTBot",
  "Google-Extended",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "Applebot-Extended",
  "Bytespider",
  "meta-externalagent",
] as const;

/** Google's limits, roughly: longer titles and descriptions are cut off in results. */
export const TITLE_RANGE = [15, 60] as const;
export const DESCRIPTION_RANGE = [70, 160] as const;
