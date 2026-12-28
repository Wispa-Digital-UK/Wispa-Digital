/*
 * What the CV check knows about words. Add to these when HR finds a skill it misses: a new name for something goes on
 * its line in `sameThing`.
 */

/** Different names for one thing. Capitals, plurals and endings such as -ing or -er don't need listing. */
export const sameThing: readonly (readonly string[])[] = [
  ["javascript", "js", "es6", "ecmascript"],
  ["typescript", "ts"],
  ["react", "reactjs", "react.js"],
  ["nextjs", "next.js", "next js"],
  ["vue", "vuejs", "vue.js"],
  ["angular", "angularjs", "angular.js"],
  ["nodejs", "node.js", "node js"],
  ["express.js", "expressjs", "express js"],
  ["html", "html5"],
  ["css", "css3"],
  ["tailwind", "tailwindcss", "tailwind css"],
  ["sass", "scss"],
  ["frontend", "front end"],
  ["backend", "back end"],
  ["fullstack", "full stack"],
  [".net", "dotnet", "asp.net", "net core"],
  ["c#", "csharp", "c sharp"],
  ["c++", "cpp"],
  ["go", "golang"],
  ["postgresql", "postgres", "psql"],
  ["mongodb", "mongo"],
  ["sql server", "mssql", "ms sql"],
  ["rest api", "restful api", "rest", "restful"],
  ["graphql", "graph ql"],
  ["kubernetes", "k8s"],
  ["aws", "amazon web services"],
  ["azure", "microsoft azure"],
  ["google cloud", "gcp", "google cloud platform"],
  ["ci cd", "cicd", "continuous integration", "continuous delivery", "continuous deployment"],
  ["github actions"],
  ["gitlab ci"],
  ["jenkins"],
  ["machine learning", "ml"],
  ["artificial intelligence", "ai"],
  ["wordpress", "word press"],
  ["woocommerce", "woo commerce"],
  ["ecommerce", "e commerce", "online shop", "online store"],
  ["shopify plus", "shopifyplus"],
  ["ui", "user interface"],
  ["ux", "user experience"],
  ["figma"],
  ["photoshop", "adobe photoshop"],
  ["illustrator", "adobe illustrator"],
  ["indesign", "adobe indesign"],
  ["after effects", "adobe after effects"],
  ["premiere", "adobe premiere", "premiere pro"],
  ["seo", "search engine optimisation"],
  ["ppc", "pay per click"],
  ["google ads", "adwords", "google adwords"],
  ["meta ads", "facebook ads", "instagram ads"],
  ["google analytics", "ga4"],
  ["social media", "smm", "social media marketing"],
  ["email marketing", "klaviyo", "mailchimp"],
  ["copywriting", "copy writing", "copywriter"],
  ["crm", "customer relationship management"],
  ["excel", "ms excel", "microsoft excel"],
  ["word", "ms word", "microsoft word"],
  ["microsoft office", "ms office", "office 365", "microsoft 365"],
  ["powerpoint", "power point"],
  ["power bi", "powerbi"],
  ["quality assurance", "qa"],
  ["project management", "project manager"],
  ["customer service", "customer support", "customer care"],
  ["human resources", "hr"],
  ["build", "built"],
  ["bachelor", "bachelor's degree", "bachelors", "bsc", "b sc", "bscs", "bs", "ba in", "ba degree", "ba hons", "beng", "b eng", "btech", "b tech", "bba", "undergraduate degree"],
  ["master degree", "masters degree", "master of", "masters in", "msc", "m sc", "ms in", "mscs", "mphil", "mba", "meng", "postgraduate degree"],
  ["doctorate", "phd", "ph d"],
  ["degree"],
];

/** Something that also proves something else: a master's shows a degree. */
export const alsoShows: Readonly<Record<string, readonly string[]>> = {
  bachelor: ["degree"],
  "master degree": ["bachelor", "degree"],
  doctorate: ["master degree", "bachelor", "degree"],
  "shopify plus": ["shopify"],
  nextjs: ["react"],
  "express.js": ["nodejs"],
  tailwind: ["css"],
  "google ads": ["ppc"],
  "github actions": ["ci cd", "git"],
  "gitlab ci": ["ci cd", "git"],
  jenkins: ["ci cd"],
  github: ["git"],
  gitlab: ["git"],
};

/** Ordinary English words that are also skills: in a CV they only count with a capital. */
export const needsCapital: readonly string[] = ["go", "r", "c", "swift", "rust", "less", "spark", "express", "flask", "rails", "dart", "excel", "word", "rest", "bs"];

/** Words in a requirement that say nothing about what to look for. */
export const fillerWords: readonly string[] = (
  "a an and the of in on at to for with by from as or is are be been have has had having our your their this that who will can must should " +
  "strong solid good great excellent proven deep sound advanced extensive hands practical working relevant previous prior demonstrable essential required preferred desirable ideally plus " +
  "knowledge experience experienced experiences understanding ability able skill skills skilled proficiency proficient expertise expert familiarity familiar background competent confident confidence fluent " +
  "using use used such like including include etc eg ie similar equivalent equal other related various least minimum min more than over year years yr yrs level well very any some up"
).split(" ");

/** Words that add little next to a named skill: "Python programming" is looked for as "Python". */
export const weakWords: readonly string[] = ["development", "programming", "framework", "language", "library", "tool", "technology", "platform", "coding"];

/** Words too broad to stand for a skill alone, so "web development" keeps both. */
export const broadWords: readonly string[] = ["web", "mobile", "software", "game", "app", "application", "business", "product", "personal", "international"];
