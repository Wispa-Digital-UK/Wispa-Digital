import type { Metadata } from "next";
import { InvoiceList } from "@/components/portal/InvoiceList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card } from "@/components/ui/card";
import { formatPounds } from "@/lib/billing";
import { requirePortalPermission } from "@/lib/portal-auth";
import { listClientInvoices } from "@/services/invoices";

export const metadata: Metadata = { title: "Invoices" };

export default async function PortalInvoicesPage() {
  const actor = await requirePortalPermission("finance");
  const invoices = await listClientInvoices(actor);
  const owed = invoices.reduce((sum, invoice) => sum + invoice.balance, 0);
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Invoices"
        description={owed > 0 ? `${formatPounds(owed)} left to pay across your invoices.` : "Every invoice we've sent you. Nothing is waiting to be paid."}
      />
      <Card>
        <InvoiceList invoices={invoices} />
      </Card>
    </div>
  );
}
