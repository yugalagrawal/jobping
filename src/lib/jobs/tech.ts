/** Finds the tools and languages a job ad mentions, so cards can show a tech stack and people can filter by it. */

// [label shown, pattern]. Order matters only for ties.
const TECH: [string, RegExp][] = [
  ["Python", /\bpython\b/i], ["Java", /\bjava\b(?!\s*script)/i], ["JavaScript", /\bjavascript\b|\bjs\b/i], ["TypeScript", /\btypescript\b/i],
  ["Go", /\bgolang\b|\bgo (?:lang|developer|engineer)\b|\bgo,/i], ["Rust", /\brust\b/i], ["C++", /\bc\+\+/i], ["C#", /\bc#|\.net\b|\bdotnet\b/i],
  ["Kotlin", /\bkotlin\b/i], ["Swift", /\bswift\b(?!\s*payments)/i], ["Ruby", /\bruby\b|\brails\b/i], ["PHP", /\bphp\b|\blaravel\b/i], ["Scala", /\bscala\b/i],
  ["React", /\breact(?:\.js|js)?\b(?!\s*native)/i], ["React Native", /\breact native\b/i], ["Angular", /\bangular(?:js)?\b/i], ["Vue", /\bvue(?:\.js|js)?\b/i],
  ["Next.js", /\bnext\.?js\b/i], ["Node.js", /\bnode\.?js\b|\bnode\b(?=.*\b(?:express|backend|server)\b)/i], ["Django", /\bdjango\b/i], ["Flask", /\bflask\b/i], ["FastAPI", /\bfastapi\b/i], ["Spring", /\bspring ?boot\b|\bspring (?:framework|mvc|security|cloud|data)\b/i],
  ["Flutter", /\bflutter\b/i], ["Android", /\bandroid\b/i], ["iOS", /\bios\b/i],
  ["AWS", /\baws\b|\bamazon web services\b/i], ["GCP", /\bgcp\b|\bgoogle cloud\b/i], ["Azure", /\bazure\b/i],
  ["Kubernetes", /\bkubernetes\b|\bk8s\b/i], ["Docker", /\bdocker\b/i], ["Terraform", /\bterraform\b/i], ["Jenkins", /\bjenkins\b/i], ["CI/CD", /\bci\/cd\b/i], ["Linux", /\blinux\b/i],
  ["SQL", /\bsql\b(?!\s*server)/i], ["PostgreSQL", /\bpostgres(?:ql)?\b/i], ["MySQL", /\bmysql\b/i], ["MongoDB", /\bmongo(?:db)?\b/i], ["Redis", /\bredis\b/i], ["Elasticsearch", /\belasticsearch\b|\belastic search\b/i],
  ["Kafka", /\bkafka\b/i], ["Spark", /\bapache spark\b|\bpyspark\b|\bspark ?(?:sql|streaming|mllib|jobs?)\b|\bspark\b(?=[^.]{0,80}\b(?:hadoop|scala|databricks|kafka|hive)\b)/i], ["Hadoop", /\bhadoop\b/i], ["Airflow", /\bairflow\b/i], ["dbt", /\bdbt\b/i], ["Snowflake", /\bsnowflake\b/i], ["BigQuery", /\bbigquery\b/i], ["Databricks", /\bdatabricks\b/i],
  ["Tableau", /\btableau\b/i], ["Power BI", /\bpower ?bi\b/i], ["Excel", /\b(?:advanced|ms|microsoft) excel\b|\bexcel (?:spreadsheets?|sheets?|formulas?|macros?|skills|proficiency|models?|modell?ing)\b|\bvba\b|\bpivot tables?\b/i], ["Looker", /\blooker\b/i],
  ["Machine Learning", /\bmachine learning\b|\bml\b/i], ["Deep Learning", /\bdeep learning\b/i], ["LLMs", /\bllms?\b|\bgenerative ai\b|\bgenai\b/i], ["NLP", /\bnlp\b/i], ["Computer Vision", /\bcomputer vision\b/i],
  ["TensorFlow", /\btensorflow\b/i], ["PyTorch", /\bpytorch\b/i], ["Pandas", /\bpandas\b/i],
  ["GraphQL", /\bgraphql\b/i], ["REST APIs", /\brest(?:ful)? apis?\b/i], ["Microservices", /\bmicroservices?\b/i],
  ["Selenium", /\bselenium\b/i], ["Cypress", /\bcypress\b/i], ["Figma", /\bfigma\b/i],
  ["Salesforce", /\bsalesforce\b/i], ["SAP", /\bsap\b/i], ["Jira", /\bjira\b/i], ["SEO", /\bseo\b/i],
];

export const TECH_OPTIONS = TECH.map(([label]) => label);

/** Up to `max` technologies mentioned, the ones named most often first. */
export function extractTech(text: string | undefined | null, max = 6, title = ""): string[] {
  if (!text) return [];
  const plain = text.includes("<") || text.includes("&lt;") ? text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]+>/g, " ") : text;
  const found: [string, number][] = [];
  for (const [label, re] of TECH) {
    const hits = plain.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
    const inTitle = title && new RegExp(re.source, re.flags.replace("g", "")).test(title);
    if (hits || inTitle) found.push([label, (hits?.length ?? 0) + (inTitle ? 5 : 0)]); // named in the title counts most
  }
  return found.sort((a, b) => b[1] - a[1]).slice(0, max).map(([l]) => l);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True when the title or ad text mentions this technology. Known tools use their own pattern; anything else is a whole-word match. */
export function mentionsTech(label: string, haystack: string): boolean {
  const known = TECH.find(([l]) => l.toLowerCase() === label.toLowerCase());
  const re = known ? known[1] : new RegExp(`(?<![a-z0-9])${escapeRe(label.toLowerCase())}(?![a-z0-9])`, "i");
  return re.test(haystack);
}

/** Role words people type into the tech box ("Backend", "Full stack"). They describe a job, not a tool, so they never filter. */
const ROLE_WORDS = new Set(["backend", "back end", "back-end", "frontend", "front end", "front-end", "full stack", "fullstack", "full-stack", "software", "developer", "development", "engineer", "engineering", "programming", "coding", "web", "mobile", "apps", "app", "tech", "technology", "data"]);
export const realTech = (list: string[] | undefined) => (list ?? []).filter((w) => w.trim() && !ROLE_WORDS.has(w.trim().toLowerCase()));

/** A required tech must appear in the job title or its description (or be one of the tags found there). No tech named = the job is dropped. */
export function techOk(job: { title: string; tags?: string[]; text?: string }, wantedRaw: string[] | undefined): boolean {
  const wanted = realTech(wantedRaw);
  if (!wanted.length) return true;
  const hay = `${job.title}\n${job.text ?? ""}`;
  const tags = (job.tags ?? []).map((t) => t.toLowerCase());
  return wanted.some((w) => tags.includes(w.toLowerCase()) || mentionsTech(w, hay));
}
