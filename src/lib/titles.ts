/** Job titles offered as suggestions while someone types. [title, other names people type for it] */
const LIST: [string, string][] = [
  ["Product Manager", "pm"], ["Senior Product Manager", "spm"], ["Associate Product Manager", "apm"], ["Technical Product Manager", "tpm"], ["Group Product Manager", "gpm"], ["Product Owner", "po"], ["Program Manager", "tpm"], ["Product Analyst", ""],
  ["Software Engineer", "sde swe developer"], ["Senior Software Engineer", "sse sde3 sde 3"], ["Software Development Engineer", "sde"], ["Backend Engineer", "backend developer java node"], ["Frontend Engineer", "frontend developer react ui"], ["Full Stack Engineer", "fullstack developer"], ["Mobile Engineer", "android ios flutter"], ["Staff Engineer", "principal"], ["Engineering Manager", "em"], ["DevOps Engineer", "sre cloud"], ["Site Reliability Engineer", "sre"], ["QA Engineer", "sdet tester testing"],
  ["Data Engineer", "de etl big data"], ["Senior Data Engineer", "sde data"], ["Data Scientist", "ds ml"], ["Data Analyst", "analytics sql"], ["Machine Learning Engineer", "ml ai"], ["Analytics Engineer", ""], ["Business Intelligence Analyst", "bi"], ["Business Analyst", "ba"],
  ["UX Designer", "ux ui"], ["Product Designer", "ux ui"], ["UI Designer", "ux ui visual"], ["Graphic Designer", ""],
  ["Marketing Manager", ""], ["Growth Manager", "performance marketing"], ["Content Marketing Manager", "content writer seo"], ["Brand Manager", ""], ["Digital Marketing Manager", "seo sem"],
  ["Sales Manager", ""], ["Account Executive", "ae sales"], ["Business Development Manager", "bd bdm"], ["Customer Success Manager", "csm"],
  ["Project Manager", "pmo delivery"], ["Operations Manager", "ops"], ["HR Manager", "human resources talent recruiter"], ["Finance Manager", "accounts"], ["Technical Writer", ""], ["Solutions Architect", "sa"], ["Security Engineer", "infosec cyber"],
];

export const TITLE_IDEAS = LIST.map(([t]) => t);
export const TITLE_ALIASES: Record<string, string> = Object.fromEntries(LIST.map(([t, a]) => [t, a]));
