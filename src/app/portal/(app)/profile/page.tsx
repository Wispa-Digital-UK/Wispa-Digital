import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProfileForm } from "@/components/portal/ProfileForm";
import { ProfilePhotoForm } from "@/components/portal/ProfilePhotoForm";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { getPortalProfile } from "@/services/portal-account";
import { changePortalPasswordAction } from "./actions";

export const metadata: Metadata = { title: "Profile" };

export default async function PortalProfilePage() {
  const actor = await requireClientSession();
  const profile = await getPortalProfile(actor);
  const company = [
    { label: "Company", value: profile.company.name },
    { label: "Email", value: profile.company.email },
    { label: "Phone", value: profile.company.phone },
    { label: "Website", value: profile.company.website },
  ];

  return (
    <div className="space-y-6">
      <PortalPageHeader title="Profile" description="Your photo, details and password." />
      <Card>
        <CardHeader title="Photo" />
        <CardBody>
          <ProfilePhotoForm name={profile.name} photo={profile.photo} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Your details" description={`Your name is how the team sees you. You sign in as ${profile.email}; to change that, ask the team.`} />
        <CardBody>
          <ProfileForm name={profile.name} phone={profile.phone} jobTitle={profile.jobTitle} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Company details" description="Kept by the team. Send us a message if anything here needs changing." />
        <CardBody>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {company.map((item) => (
              <div key={item.label}>
                <dt className="text-xs text-ink-500">{item.label}</dt>
                <dd className="mt-0.5 break-words text-ink-950">{item.value || "Not given"}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Change password" description="Your other devices are signed out when you change it." />
        <CardBody>
          <ChangePasswordForm action={changePortalPasswordAction} />
        </CardBody>
      </Card>
    </div>
  );
}
