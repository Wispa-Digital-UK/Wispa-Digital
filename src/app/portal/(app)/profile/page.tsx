import { BellRing, Building2, Globe, KeyRound, Mail, Phone, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { EmailPreferencesForm } from "@/components/portal/EmailPreferencesForm";
import { PortalCardHeader } from "@/components/portal/PortalCardHeader";
import { PortalHero } from "@/components/portal/PortalHero";
import { ProfileForm } from "@/components/portal/ProfileForm";
import { ProfilePhotoForm } from "@/components/portal/ProfilePhotoForm";
import { TimeZoneNote } from "@/components/portal/TimeZoneNote";
import { Card, CardBody } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { getPortalProfile } from "@/services/portal-account";
import { changePortalPasswordAction } from "./actions";

export const metadata: Metadata = { title: "Profile" };

const chip = "inline-flex max-w-full items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-[13px] text-slate-200 ring-1 ring-white/10 ring-inset";

/** The client's own account: photo and details, which emails they get, their company as we have it, and their password. */
export default async function PortalProfilePage() {
  const actor = await requireClientSession();
  const profile = await getPortalProfile(actor);
  const website = profile.company.website;
  const company = [
    { icon: Building2, label: "Company", value: profile.company.name, href: null },
    { icon: Mail, label: "Email", value: profile.company.email, href: profile.company.email ? `mailto:${profile.company.email}` : null },
    { icon: Phone, label: "Phone", value: profile.company.phone, href: profile.company.phone ? `tel:${profile.company.phone.replace(/\s+/g, "")}` : null },
    { icon: Globe, label: "Website", value: website?.replace(/^https?:\/\//, "") ?? null, href: website && /^https?:\/\//.test(website) ? website : null },
  ];

  return (
    <div className="space-y-6">
      <PortalHero
        icon={UserRound}
        eyebrow="Profile"
        title={profile.name}
        description={profile.jobTitle ? `${profile.jobTitle} at ${profile.company.name}` : profile.company.name}
        visual={<ProfilePhotoForm name={profile.name} photo={profile.photo} />}
      >
        <ul className="flex flex-wrap gap-2">
          <li className={chip}>
            <Mail className="size-4 shrink-0 text-teal-300" aria-hidden="true" /> <span className="truncate">{profile.email}</span>
          </li>
          {profile.phone ? (
            <li className={chip}>
              <Phone className="size-4 shrink-0 text-teal-300" aria-hidden="true" /> {profile.phone}
            </li>
          ) : null}
          <li>
            <TimeZoneNote className={chip} />
          </li>
        </ul>
      </PortalHero>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <PortalCardHeader icon={UserRound} title="Your details" description={`How the team sees you. You sign in as ${profile.email}; to change that, ask the team.`} />
            <CardBody>
              <ProfileForm name={profile.name} phone={profile.phone} jobTitle={profile.jobTitle} />
            </CardBody>
          </Card>
          <Card>
            <PortalCardHeader icon={BellRing} title="Email notifications" description="Pick what lands in your inbox." />
            <CardBody>
              <EmailPreferencesForm emails={profile.emails} canMessage={portalCan(actor, "messages")} canMeet={portalCan(actor, "meetings")} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <PortalCardHeader icon={Building2} tone="neutral" title="Company details" description="Kept by the team. Send us a message if anything needs changing." />
            <ul className="divide-y divide-line">
              {company.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-center gap-3.5 px-5 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink-100 text-ink-600" aria-hidden="true">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-ink-500">{label}</p>
                    {value && href ? (
                      <a
                        href={href}
                        target={Icon === Globe ? "_blank" : undefined}
                        rel={Icon === Globe ? "noreferrer" : undefined}
                        className="block truncate text-sm font-medium text-ink-950 hover:text-accent-700"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className={value ? "truncate text-sm font-medium text-ink-950" : "text-sm text-ink-400"}>{value || "Not given"}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <PortalCardHeader icon={KeyRound} tone="warning" title="Password" description="Your other devices are signed out when you change it." />
            <CardBody>
              <ChangePasswordForm action={changePortalPasswordAction} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
