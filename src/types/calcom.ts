/** Cal.com (Cloud or self-hosted) settings, read from the environment. Server only: the API key never reaches a page. */
export interface CalConfig {
  baseUrl: string;
  /** Cal.com Cloud (cal.com) rather than a self-hosted instance: its booker script and API live on their own hosts. */
  cloud: boolean;
  username: string;
  eventSlug: string;
  /** The event type job interviews are booked with. */
  interviewSlug: string;
  webhookSecret: string;
  /** Both set, or neither: the API v2 service's address and a key. */
  api: { url: string; key: string } | null;
}

/** A meeting the team books on Cal.com from the admin: who it is with and when (the event type sets the length). */
export interface CalNewBooking {
  projectId: string;
  startsAt: Date;
  attendee: { name: string; email: string };
}

/** A job interview booked from the admin. Its length is the event type's; its times are shown in `timeZone`. */
export interface CalNewInterview {
  startsAt: Date;
  timeZone: string;
  attendee: { name: string; email: string };
}

/** Where to look for free times: an event type, between two moments. */
export interface CalSlotSearch {
  eventSlug: string;
  from: Date;
  to: Date;
  timeZone: string;
  /** The booking being moved, so the time it holds counts as free. */
  movingUid?: string | null;
}

/** A free time, and how long the event lasts (null when Cal.com doesn't say). */
export interface CalFreeSlot {
  start: string;
  minutes: number | null;
}

/** What an interview keeps of its Cal.com booking. */
export interface CalInterviewBooking {
  uid: string;
  meetingUrl: string;
  endsAt: Date;
}

/** How "Add meeting" saved a meeting: booked on Cal.com (it sends the invite and makes the link) or added by hand. */
export type MeetingAddedBy = "cal" | "hand";

/** The slot picker's answer for one day: still loading, the free times (ISO), or why there are none. */
export type CalSlotsState = { status: "loading" } | { status: "ready"; slots: string[] } | { status: "failed"; message: string };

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
  /** Where the booker's script loads from: app.cal.com for Cal.com Cloud, the instance itself when self-hosted. */
  scriptUrl: string;
  calLink: string;
  config: Record<string, string>;
}

export interface PortalBooking {
  projects: { id: string; name: string }[];
  selected: { id: string; name: string; link: string; embed: CalEmbed } | null;
}
