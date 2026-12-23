/** A plain portal path: no other site, no `..`, no query. Only these are followed from a client's notification. */
export const isPortalPath = (link: string) => /^\/portal(\/[\w-]+)*$/.test(link);
