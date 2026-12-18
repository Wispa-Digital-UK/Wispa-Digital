import type { LucideIcon } from "lucide-react";
import type { ClientDeliverable, ClientProject, PortalAlert, PortalEvent } from "@/types/models/portal";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** A portal tab that isn't built yet: its heading and what it will hold. */
export interface PortalSection {
  title: string;
  description: string;
}

export interface PortalNavProps {
  /** A column in the sidebar, or a scrolling row of tabs on small screens. */
  layout: "rail" | "tabs";
}

export interface PortalProfileMenuProps {
  name: string;
  email: string;
  clientName: string;
}

export interface ProgressBarProps {
  value: number;
  label: string;
}

export interface ProjectProgressListProps {
  projects: ClientProject[];
}

export interface DeliverableListProps {
  deliverables: ClientDeliverable[];
}

export interface PortalActivityListProps {
  events: PortalEvent[];
}

export interface PortalAlertsProps {
  alerts: PortalAlert[];
}

export interface PortalPlaceholderProps {
  section: PortalSection;
}
