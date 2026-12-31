import type { FactConfig, SuggestionConfig } from "@/types/scoring";
import type { CvFact, DecisionKind, DegreeFit, ScoredFrom, ScoringCategory, ScoringSetup, ScoringSkill, SkillPlace, Suggestion } from "@/types/models/scoring";
import type { ReportView } from "@/types/reports";
import type { BadgeTone } from "@/types/ui";

/** A setup's points always come to this. */
export const TOTAL_POINTS = 100;

export const MAX_CATEGORIES = 12;
export const MAX_SKILLS = 40;
export const MAX_WORDS = 40;

export const suggestions: Record<Suggestion, SuggestionConfig> = {
  accept: { label: "Accept", report: "Accept – Shortlist for Interview", tone: "success", ring: "text-emerald-500 dark:text-emerald-300" },
  waitlist: { label: "Waitlist", report: "Hold – Waitlist / 2nd Round", tone: "warning", ring: "text-amber-600 dark:text-amber-300" },
  over_experienced: { label: "Over-experienced", report: "Hold – Over-experienced", tone: "accent", ring: "text-cyan-600 dark:text-cyan-300" },
  reject: { label: "Reject", report: "Reject", tone: "danger", ring: "text-rose-600 dark:text-rose-300" },
  check: { label: "Please check", report: "Please check", tone: "neutral", ring: "text-ink-500" },
};

/** The next step for each suggestion. Reject has its own wording for a CV that can't be read. */
export const nextSteps: Record<Suggestion, string> = {
  accept: "Shortlist them and book an interview.",
  waitlist: "Keep them on the waitlist and come back if places are left.",
  over_experienced: "Ask whether the role still suits them before you decide.",
  reject: "Read the CV once yourself, then decide.",
  check: "Check the facts marked below. The suggestion follows from them.",
};

export const factLabels: Record<CvFact, FactConfig> = {
  projects: { label: "Relevant projects", hint: "How many" },
  work: { label: "Relevant work or internship", hint: "Points" },
  github: { label: "GitHub link" },
  finalYear: { label: "Final-year project" },
  extra: { label: "Competition, open source or publication" },
  degree: { label: "Degree" },
  student: { label: "Still a student" },
  years: { label: "Professional experience", hint: "Years, without internships" },
  internship: { label: "Internships", hint: "Years" },
};

export const degreeFits: Record<DegreeFit, string> = { relevant: "Relevant", related: "Related", other: "Another subject" };

export const skillPlaces: Record<SkillPlace, { label: string; tone: BadgeTone }> = {
  used: { label: "In projects or work", tone: "success" },
  listed: { label: "Only listed", tone: "warning" },
  none: { label: "Not found in CV", tone: "neutral" },
};

/** The report's tabs, named as its Excel sheets. */
export const reportViews: Record<ReportView, { label: string; hint: string }> = {
  summary: { label: "Summary", hint: "This job’s numbers and its best ten." },
  evaluation: { label: "Candidate Evaluation", hint: "Everyone scored, best first. Equal scores: the CV closer to the job text comes first, then who applied first. Scroll sideways for the rest. Location or a link missing? Open the person’s name to fill it in." },
  matrix: { label: "JD Skill Matrix", hint: "Which skills each CV shows. ✗ means not found in the CV, not that they can’t do it." },
  rubric: { label: "Scoring Rubric", hint: "How the points are given, from this job’s scoring setup." },
  duplicates: { label: "Duplicates Log", hint: "People who sent more than one CV." },
};

export const decisionKinds: Record<DecisionKind, string> = { move: "Moved", undo: "Taken back", reopen: "Reopened", interview: "Interview booked", back: "Moved back" };

/** Reasons offered with one press; anything else is typed. */
export const quickReasons = {
  rejected: ["Not enough relevant skills", "Too much experience for the role", "Not available when needed", "Position filled"],
  waitlist: ["Good, but others are stronger", "Waiting for another place", "Need to ask them something first"],
  back: ["Moved there by mistake", "The interview didn’t happen", "Want to look at them again"],
  forward: ["Strong projects", "Read the CV and disagree with the score", "Referred by someone we trust", "Another place has opened"],
} as const;

/** From this share of its points a category is a strength; from the second it is some exposure. */
export const STRONG_SHARE = 0.75;
export const SOME_SHARE = 0.4;

/** The rule for changing a stage (lib/decisions.ts), as HR reads it. */
export const MOVE_RULE = "Rejecting, moving back or going against the suggestion asks for a reason.";

/** How long after a move it can be taken back without giving a reason. */
export const UNDO_MINUTES = 10;

/** CVs read for the preview before a setup is approved: the newest, so it is ready in a few seconds. */
export const PREVIEW_CVS = 40;

/** People compared side by side. */
export const COMPARE = { from: 2, to: 4 } as const;

const skill = (name: string, points: number, words: string, flags = ""): ScoringSkill => ({
  key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  name,
  points,
  words: words.split(",").map((word) => word.trim()),
  mustHave: flags.includes("must"),
  showGap: flags.includes("gap"),
  lessIfListed: flags.includes("less"),
  inMatrix: !flags.includes("hide"),
});

const category = (key: string, name: string, reportName: string, points: number, skills: ScoringSkill[], from: ScoredFrom = "skills"): ScoringCategory => ({ key, name, reportName, points, from, skills });

/** Where the second check disagrees with the score, for a setup that doesn't say: those from before it had these limits. */
export const secondCheckLimits = { acceptMatch: 50, rejectMatch: 50 };

/** What a new setup starts from: the limits and rules most jobs keep, and no skills. */
export const blankSetup: ScoringSetup = {
  categories: [
    category("skills", "Skills", "", 80, []),
    category("evidence", "Practical Evidence", "", 15, [], "evidence"),
    category("education", "Education & Eligibility", "", 5, [], "education"),
  ],
  evidence: {
    words: [],
    projectPoints: 1.5,
    projectMax: 6,
    workPoints: 4,
    workMonths: 3,
    githubPoints: 2,
    finalYearPoints: 1,
    extraPoints: 2,
    extraWords: ["Kaggle", "hackathon", "open source", "publication", "published paper"],
    reportName: "Relevant Projects / Internships / GitHub / Work",
  },
  education: { relevantDegrees: [], relatedDegrees: [], relevantPoints: 3, relatedPoints: 2, bandPoints: 2, bandYears: null },
  acceptFrom: 85,
  holdFrom: 70,
  maxYears: null,
  listedCredit: 60,
  ...secondCheckLimits,
};

/** The ready-made setup for an AI trainee. HR can change every part of it. */
export const aiTraineeSetup: ScoringSetup = {
  ...blankSetup,
  categories: [
    category("programming", "Programming & Software Engineering", "Programming & SE", 20, [
      skill("Python", 6, "python", "must gap"),
      skill("OOP", 2, "oop, object oriented"),
      skill("DSA", 2, "dsa, data structures, algorithms"),
      skill("Git/GitHub", 2, "git, github", "gap"),
      skill("REST API/JSON", 3, "rest api, rest apis, json", "gap"),
      skill("SQL/DB", 3, "sql, postgresql, mongodb, mysql"),
      skill("Other Languages", 2, "java, javascript, typescript, c++, c#, php", "hide"),
    ]),
    category("ai-ml", "AI / ML Fundamentals", "AI/ML Fundamentals", 15, [
      skill("ML", 4, "machine learning, ml, supervised, unsupervised", "gap"),
      skill("NumPy/Pandas", 3, "numpy, pandas"),
      skill("Scikit-learn", 3, "scikit-learn, sklearn"),
      skill("Deep Learning", 3, "deep learning, neural networks, tensorflow, pytorch"),
      skill("NLP/CV", 2, "nlp, computer vision, hugging face", "hide"),
    ]),
    category("genai", "Generative AI & LLMs", "GenAI & LLMs", 20, [
      skill("LLM/GenAI", 4, "llm, llms, generative ai, genai", "gap less"),
      skill("LLM APIs", 4, "openai, gemini, anthropic, llama", "gap less"),
      skill("Prompt Eng.", 3, "prompt engineering, prompts", "gap less"),
      skill("LangChain/LangGraph/LlamaIndex", 5, "langchain, langgraph, llamaindex", "gap less"),
      skill("Agents/Chatbots", 4, "ai agent, ai agents, multi-agent, chatbot, chatbots", "less"),
    ]),
    category("rag", "RAG & Vector Databases", "RAG & Vector DB", 15, [
      skill("RAG", 5, "rag, retrieval-augmented generation", "gap less"),
      skill("Embeddings", 3, "embeddings, embedding", "gap less"),
      skill("Vector DB", 4, "vector databases, chroma, faiss, pinecone, qdrant, pgvector", "gap less"),
      skill("Semantic Search/Retrieval", 3, "semantic search, hybrid search, chunking, retrieval", "less"),
    ]),
    category("backend", "Backend & Deployment", "Backend / Deployment", 10, [
      skill("FastAPI/Flask", 4, "fastapi, flask, django", "gap"),
      skill("Docker", 2, "docker", "gap"),
      skill("Cloud", 2, "aws, azure, gcp, cloud"),
      skill("Deploy/MLOps/Eval", 2, "mlops, deployment, deployed, fine-tuning, model evaluation"),
    ]),
    category("evidence", "Practical Evidence", "", 15, [], "evidence"),
    category("education", "Education & Eligibility", "", 5, [], "education"),
  ],
  evidence: { ...blankSetup.evidence, words: ["artificial intelligence", "ai", "data science"], reportName: "Relevant Academic Projects / Internships / GitHub / AI Work" },
  education: {
    ...blankSetup.education,
    relevantDegrees: ["computer science", "software engineering", "artificial intelligence", "data science", "information technology", "computer engineering", "bscs", "bsse", "bsit", "bsai"],
    relatedDegrees: ["electrical engineering", "electronics", "mathematics", "statistics", "physics", "engineering"],
    bandYears: 2,
  },
  maxYears: 3.5,
};
