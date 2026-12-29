import type { HrEmailTemplateConfig, TemplatePlaceholder } from "@/types/hiring";
import type { HrEmailTemplateKey } from "@/types/models/hiring";

/** What each placeholder stands for, shown beside the template editor. */
export const templatePlaceholders: Record<TemplatePlaceholder, string> = {
  first_name: "The candidate’s first name",
  candidate_name: "The candidate’s full name",
  job_title: "The role they applied for",
  department: "The role’s department",
  company: "Your company name (Site settings)",
  sender_name: "Whoever sends the email",
  interview_title: "The interview’s title",
  round: "The interview round, e.g. 2",
  interview_date: "The day, e.g. Thursday, 14 January 2027",
  interview_time: "The start and end time, e.g. 10:00 to 10:45",
  time_zone: "The time zone, e.g. GMT",
  duration: "How long, e.g. 45 minutes",
  interviewers: "Who they’ll meet",
  meeting_link: "The video link, or the address in person",
  instructions: "Your notes for the candidate",
};

/**
 * The built-in wording of every candidate email. HR can save their own in Hiring › Settings, and change any email
 * before it goes. A line whose placeholders are all empty is dropped, so an in-person invite has no blank link line.
 */
export const hrEmailTemplates: Record<HrEmailTemplateKey, HrEmailTemplateConfig> = {
  application_received: {
    label: "Application received",
    hint: "Sent by itself when someone applies on the Careers page.",
    subject: "We’ve received your application for {{job_title}}",
    body: `Hi {{first_name}},

Thank you for applying for the {{job_title}} role at {{company}}. Your application has reached us and the team will read it carefully.

If your experience is a good match, we’ll be in touch about next steps. Either way, we’ll let you know how it goes.

Kind regards,
{{company}}`,
  },
  shortlisted: {
    label: "Shortlisted",
    hint: "Tell a candidate they’re through to the next step.",
    subject: "Next steps for your {{job_title}} application",
    body: `Hi {{first_name}},

Thank you for your interest in the {{job_title}} role. We enjoyed reading your application and would like to move you forward to the next stage.

We’ll be in touch shortly to arrange a conversation with the team.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  rejection: {
    label: "Not moving forward",
    hint: "Only ever sent by hand, after you have read it. Your internal reason is never included.",
    subject: "Your application for {{job_title}}",
    body: `Hi {{first_name}},

Thank you for the time you put into applying for the {{job_title}} role at {{company}}.

After careful consideration, we’ve decided not to move forward with your application on this occasion. This was not an easy decision, and we genuinely appreciate your interest in joining us.

We wish you every success in your search.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  offer: {
    label: "Offer",
    hint: "Offer-related news for a selected candidate. Attach nothing here: share the offer letter separately.",
    subject: "An offer for the {{job_title}} role",
    body: `Hi {{first_name}},

Thank you for taking the time to meet the team. We were impressed and are delighted to offer you the {{job_title}} role at {{company}}.

We’ll share the formal offer and details separately. If you have any questions in the meantime, just reply to this email.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  waitlist: {
    label: "Still under review",
    hint: "For someone on the Waitlist: we haven’t forgotten you.",
    subject: "An update on your {{job_title}} application",
    body: `Hi {{first_name}},

Thank you for your patience. Your application for the {{job_title}} role is still under review, and we haven’t made a final decision yet.

We’ll write to you as soon as there is news. If anything changes on your side in the meantime, just reply to this email.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  talent_pool: {
    label: "Kept on file",
    hint: "For the Talent Pool. It asks whether you may keep their details: write down their answer on their profile.",
    subject: "Keeping in touch about future roles at {{company}}",
    body: `Hi {{first_name}},

Thank you again for applying for the {{job_title}} role. This one wasn’t the right match, but we liked your application and would like to think of you for future roles.

May we keep your details on file for the next 12 months? Please reply to tell us yes or no. You can ask us to delete them at any time.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  withdrawn: {
    label: "Withdrawal confirmed",
    hint: "For someone who pulled out.",
    subject: "Your {{job_title}} application has been withdrawn",
    body: `Hi {{first_name}},

Thank you for letting us know. We’ve withdrawn your application for the {{job_title}} role, and there is nothing else you need to do.

Thank you for your interest in {{company}}. We wish you all the best, and you’re welcome to apply again.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  welcome: {
    label: "Welcome",
    hint: "For someone who has been hired.",
    subject: "Welcome to {{company}}, {{first_name}}",
    body: `Hi {{first_name}},

Welcome to {{company}}! We’re delighted that you’re joining us for the {{job_title}} role.

We’ll be in touch before your first day with everything you need. If you have any questions until then, just reply to this email.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  interview_invitation: {
    label: "Interview invitation",
    hint: "Sent from the scheduling wizard; you can change it before it goes.",
    subject: "Interview invitation: {{job_title}} at {{company}}",
    body: `Hi {{first_name}},

Thank you for applying for the {{job_title}} role. We’d like to invite you to an interview.

Interview: {{interview_title}} (round {{round}})
Date: {{interview_date}}
Time: {{interview_time}} ({{time_zone}})
Duration: {{duration}}
With: {{interviewers}}
Where: {{meeting_link}}

{{instructions}}

Please use the link below to confirm, or let us know if you need another time.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  interview_rescheduled: {
    label: "Interview moved",
    hint: "Sent when an interview’s time or place changes.",
    subject: "Your interview has moved: {{interview_date}}",
    body: `Hi {{first_name}},

Your interview for the {{job_title}} role has a new time.

Interview: {{interview_title}} (round {{round}})
Date: {{interview_date}}
Time: {{interview_time}} ({{time_zone}})
Duration: {{duration}}
Where: {{meeting_link}}

{{instructions}}

Please confirm the new time using the link below.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  interview_cancelled: {
    label: "Interview cancelled",
    hint: "Sent when an interview is cancelled, if you choose to tell the candidate.",
    subject: "Your interview on {{interview_date}} is cancelled",
    body: `Hi {{first_name}},

We’re sorry, but we need to cancel your {{interview_title}} interview for the {{job_title}} role on {{interview_date}} at {{interview_time}} ({{time_zone}}).

We’ll be in touch about what happens next.

Kind regards,
{{sender_name}}
{{company}}`,
  },
  interview_reminder: {
    label: "Interview reminder",
    hint: "Sent automatically a day and an hour before an interview.",
    subject: "Reminder: your interview on {{interview_date}}",
    body: `Hi {{first_name}},

A quick reminder of your interview for the {{job_title}} role.

Date: {{interview_date}}
Time: {{interview_time}} ({{time_zone}})
Where: {{meeting_link}}

{{instructions}}

We look forward to speaking with you.

Kind regards,
{{company}}`,
  },
};
