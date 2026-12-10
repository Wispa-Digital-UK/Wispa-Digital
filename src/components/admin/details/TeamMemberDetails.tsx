import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { externalHref } from "@/lib/url";
import type { TeamMemberDetailsProps } from "@/types/admin";

/** A team member, read-only. */
export function TeamMemberDetails({ member }: TeamMemberDetailsProps) {
  return (
    <DetailSection title="Profile">
      <DetailItem label="Name">{member.name}</DetailItem>
      <DetailItem label="Role">{member.role}</DetailItem>
      <DetailItem label="Visibility">
        <StatusBadge status={member.isPublished ? "live" : "hidden"} label={member.isPublished ? "Visible" : "Hidden"} />
      </DetailItem>
      <DetailItem label="LinkedIn">
        {member.linkedinUrl ? (
          <DetailLink href={externalHref(member.linkedinUrl)} external>
            {member.linkedinUrl}
          </DetailLink>
        ) : null}
      </DetailItem>
      <DetailItem label="Photo">
        <DetailImage src={member.photo?.src} shape="circle" />
      </DetailItem>
      <DetailItem label="Bio" wide>
        <DetailText text={member.bio} />
      </DetailItem>
    </DetailSection>
  );
}
