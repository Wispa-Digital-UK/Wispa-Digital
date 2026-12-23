import { ArrowRight, CheckCircle2, CornerDownRight, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RedirectForm } from "@/components/admin/seo/RedirectForm";
import { ActionButton, FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card, CardHeader } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { firstParam } from "@/lib/utils";
import { notFoundPathSchema } from "@/lib/validations/seo";
import { listNotFound, listRedirects } from "@/services/seo-redirects";
import { createRedirectAction, deleteRedirectAction, dismissNotFoundAction, setRedirectEnabledAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Redirects" };

const mono = "font-mono text-[12.5px]";

export default async function RedirectsPage({ searchParams }: PageProps<"/admin/seo/redirects">) {
  const actor = await requirePermission("seo:view");
  const params = await searchParams;
  const from = notFoundPathSchema.safeParse(firstParam(params.from) ?? "").data;
  const added = firstParam(params.added);
  const [redirects, misses] = await Promise.all([listRedirects(actor), listNotFound(actor)]);

  return (
    <div className="grid gap-6">
      {added ? (
        <p className="flex animate-fade-in items-center gap-2.5 rounded-card bg-success-50 px-4 py-3 text-sm text-success-700 ring-1 ring-success-600/20 ring-inset" role="status">
          <CheckCircle2 className="size-4 shrink-0 text-success-600" aria-hidden="true" />
          <span>
            <span className={mono}>{added}</span> now redirects. It works straight away.
          </span>
        </p>
      ) : null}

      <Card id="add-redirect" className="scroll-mt-24 motion-safe:animate-rise">
        <CardHeader title="Add a redirect" description="Send visitors and search engines from an address that no longer exists to the right page." />
        <div className="p-5">
          <RedirectForm key={from ?? "blank"} action={createRedirectAction} initial={from ? { sourcePath: from } : undefined} submitLabel="Add redirect" layout="inline" />
        </div>
      </Card>

      <Card className="motion-safe:animate-rise motion-safe:[animation-delay:60ms]">
        <CardHeader
          title="Redirects"
          description={`${plural(redirects.length, "redirect")}. Changing a live blog post's address adds one automatically.`}
        />
        {redirects.length === 0 ? (
          <EmptyState title="No redirects yet" description="Add one above, or pick an address from the missing pages below." />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>From</TH>
                <TH>To</TH>
                <TH>Kind</TH>
                <TH className="text-right">Visits</TH>
                <TH>On</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {redirects.map((item) => (
                <TR key={item.id}>
                  <TD>
                    <span className={`${mono} text-ink-950`}>{item.sourcePath}</span>
                    {item.note ? <span className="block max-w-64 truncate text-xs text-ink-500">{item.note}</span> : null}
                  </TD>
                  <TD>
                    <span className="inline-flex max-w-72 items-center gap-1.5 text-ink-700">
                      <ArrowRight className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />
                      <span className={`${mono} truncate`} title={item.destination}>
                        {item.destination}
                      </span>
                    </span>
                  </TD>
                  <TD>
                    <Badge tone={item.statusCode === 308 ? "accent" : "neutral"}>{item.statusCode === 308 ? "Permanent" : "Temporary"}</Badge>
                  </TD>
                  <TD className="text-right tabular-nums">
                    {item.hits}
                    {item.lastHitAt ? <span className="block text-xs text-ink-500">last <LocalTime value={item.lastHitAt} format="date" /></span> : null}
                  </TD>
                  <TD>
                    <FlagToggle checked={item.isEnabled} label={`On: ${item.sourcePath}`} action={setRedirectEnabledAction.bind(null, item.id)} />
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/seo/redirects/${item.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteRedirectAction.bind(null, item.id)}
                        variant="ghost"
                        ariaLabel={`Delete the redirect from ${item.sourcePath}`}
                        confirm={{
                          title: "Delete this redirect?",
                          body: (
                            <>
                              Visitors to <span className={mono}>{item.sourcePath}</span> will see the “page not found” page.
                            </>
                          ),
                        }}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card id="not-found" className="scroll-mt-24 motion-safe:animate-rise motion-safe:[animation-delay:120ms]">
        <CardHeader
          title="Missing pages"
          description="Addresses visitors asked for that don't exist, most visited first. Redirect the ones that should lead somewhere; kept for 90 days."
          actions={
            misses.length ? (
              <ActionButton
                action={dismissNotFoundAction.bind(null, null)}
                variant="ghost"
                confirm={{ title: "Clear the missing pages list?", body: "Every logged address is removed. New ones are logged as visitors find them.", confirmLabel: "Clear list" }}
              >
                Clear list
              </ActionButton>
            ) : null
          }
        />
        {misses.length === 0 ? (
          <EmptyState title="No missing pages logged" description="When someone opens an address that doesn't exist, it shows up here." />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Address</TH>
                <TH className="text-right">Visits</TH>
                <TH>Last seen</TH>
                <TH>Came from</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {misses.map((miss) => (
                <TR key={miss.path}>
                  <TD>
                    <span className={`${mono} break-all text-ink-950`}>{miss.path}</span>
                  </TD>
                  <TD className="text-right tabular-nums">{miss.hits}</TD>
                  <TD className="whitespace-nowrap text-ink-700"><LocalTime value={miss.lastSeen} format="date" /></TD>
                  <TD>
                    {miss.lastReferrer ? (
                      <a href={miss.lastReferrer} target="_blank" rel="noreferrer noopener" className="inline-flex max-w-56 items-center gap-1 text-xs text-accent-700 hover:underline">
                        <span className="truncate">{miss.lastReferrer.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    ) : (
                      <span className="text-xs text-ink-400">Direct or unknown</span>
                    )}
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/seo/redirects?from=${encodeURIComponent(miss.path)}#add-redirect`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent-50 px-3 text-[13px] font-medium text-accent-700 hover:bg-accent-100"
                      >
                        <CornerDownRight className="size-3.5" aria-hidden="true" /> Redirect
                        <span className="sr-only"> {miss.path}</span>
                      </Link>
                      <ActionButton action={dismissNotFoundAction.bind(null, miss.path)} variant="ghost" ariaLabel={`Dismiss ${miss.path}`}>
                        Dismiss
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
