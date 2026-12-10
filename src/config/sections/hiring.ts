import { ACCENT_HELP, defineSection, f } from "@/lib/page-fields";

export const hiringSection = defineSection({
  label: "Hiring",
  description: "How hiring works, step by step.",
  icon: "careers",
  numbers: 1,
  tone: "light",
  fields: {
    label: f.text("Label", { max: 50 }),
    title: f.textarea("Heading", { max: 120, rows: 2, help: ACCENT_HELP }),
    steps: f.list(
      "Steps",
      "Step",
      {
        title: f.text("Title", { max: 40 }),
        text: f.textarea("Description", { max: 200, rows: 3 }),
      },
      // Four steps fill the four-column line that draws across them.
      { fixed: true },
    ),
  },
  defaults: {
    label: "How hiring works",
    title: "Four steps, *no runaround.*",
    steps: [
      { title: "Send your work", text: "A portfolio, a repo, a few pieces you are proud of and a note on what you want to do next." },
      { title: "A conversation", text: "We talk through your work, how you think and the kind of problems you enjoy." },
      { title: "Meet the team", text: "You meet the people you would work with day to day." },
      { title: "Decision", text: "A clear yes or no, with honest feedback either way." },
    ],
  },
});
