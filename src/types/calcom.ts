/** Cal.com (self-hosted) settings, read from the environment. Server only: the API key never reaches a page. */
export interface CalConfig {
  baseUrl: string;
  username: string;
  eventSlug: string;
  webhookSecret: string;
  /** Both set, or neither: the API v2 service's address and a key. */
  api: { url: string; key: string } | null;
}

/** A booking's verified project reference: which project, and whether the team booked it for the client. */
export interface CalProjectRef {
  projectId: string;
  byTeam: boolean;
}

export type CalTrigger = "BOOKING_CREATED" | "BOOKING_RESCHEDULED" | "BOOKING_CANCELLED";

/** One booking change, from a webhook or a sync, in the shape the meetings table needs. */
export interface CalBookingChange {
  trigger: CalTrigger;
  uid: string;
  /** The booking a reschedule replaced, when Cal.com says. */
  previousUid: string | null;
  title: string;
  startsAt: Date;
  endsAt: Date;
  meetingUrl: string | null;
  attendee: { name: string | null; email: string } | null;
  /** The signed project reference from the booking's metadata. */
  ref: string | null;
  /** Booked by the team from the project workspace, not by the client. Only ever taken from the signed reference. */
  byTeam: boolean;
}

/** Who is booking, to fill in the Cal.com booking form. */
export interface CalPrefill {
  name?: string | null;
  email?: string | null;
  byTeam?: boolean;
}

/** What happened to the meetings table after a booking change. */
export interface CalRecordResult {
  meetingId: string;
  projectId: string;
  projectName: string;
  clientId: string;
  change: "booked" | "rescheduled" | "cancelled" | "updated";
}

/** The project workspace's booking card. */
export interface ProjectBooking {
  /** The booking page for this project, to send the client. */
  clientLink: string;
  /** The same page filled in with the main contact, for the team to book on their behalf. */
  teamLink: string | null;
  /** An API key is set, so meetings can be synced and cancelled from here. */
  canSync: boolean;
}

/** The portal's booking panel. */
/** What Cal.com's embedded booker needs: the instance, the event and the booking's prefill and project reference. */
export interface CalEmbed {
  origin: string;
  calLink: string;
  config: Record<string, string>;
}

export interface PortalBooking {
  projects: { id: string; name: string }[];
  selected: { id: string; name: string; link: string; embed: CalEmbed } | null;
}
