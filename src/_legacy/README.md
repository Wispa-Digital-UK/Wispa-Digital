# Retired screens

Proposals and invoices were taken out of the admin and the portal on 22 Dec 2026 (`retiredModules` in
`src/config/permissions.ts`). Their screens are parked here, outside `src/app`, so they are no longer routes; the
TypeScript and ESLint configs skip this folder.

Each file keeps its old path below this folder:

- `app/admin/proposals`, `app/admin/invoices` were `src/app/admin/(shell)/proposals` and `.../invoices`
- `app/portal/proposals`, `app/portal/invoices` were `src/app/portal/(app)/proposals` and `.../invoices`
- `components/...` were `src/components/...`

To bring one back: move its files to the old path, take its module off `retiredModules` (and `finance` off
`retiredPortalPermissions` for the portal), and drop its entries from `redirects()` in `next.config.ts`.

The services, models, tables and the public `/proposal/[token]` and `/invoice/[token]` pages never moved.
