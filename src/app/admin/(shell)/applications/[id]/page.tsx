import { redirect } from "next/navigation";

/** Old links to an application open its drawer on the Applicants board. */
export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  redirect(`/admin/applications?open=${encodeURIComponent(id)}`);
}
