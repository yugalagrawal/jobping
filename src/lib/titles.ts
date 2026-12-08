/**
 * Job titles people can pick from. One line per title: "Title | other names people type for it".
 * Search matches the title and every other name, so "sde1", "sde 1" and "software engineer i" all find the same entry.
 */
const RAW = `
## Product
Product Manager | pm product mgr
Associate Product Manager | apm
Senior Product Manager | spm sr pm sr product manager
Lead Product Manager | lead pm
Principal Product Manager | ppm
Group Product Manager | gpm
Director of Product | product director
VP of Product | vp product
Chief Product Officer | cpo
Head of Product
Technical Product Manager | tpm technical pm
AI Product Manager | aipm
Growth Product Manager | growth pm
Platform Product Manager
Product Owner | po
Product Analyst
Product Operations Manager | product ops
Product Marketing Manager | pmm
Technical Program Manager | tpm program manager technical
Program Manager | pgm
Senior Program Manager
Product Designer | ux ui product design
## Software engineering
Software Engineer | swe sde developer programmer
Software Engineer I | sde1 sde 1 sde-1 swe1 swe 1 sde i junior software engineer
Software Engineer II | sde2 sde 2 sde-2 swe2 swe 2 sde ii
Software Engineer III | sde3 sde 3 sde-3 swe3 swe 3 sde iii
Software Development Engineer | sde
Software Development Engineer I | sde1 sde 1
Software Development Engineer II | sde2 sde 2
Software Development Engineer III | sde3 sde 3
Senior Software Engineer | sse sr software engineer sr swe senior sde
Senior Software Development Engineer | senior sde sde3
Staff Software Engineer | staff engineer staff swe
Principal Software Engineer | principal engineer
Software Engineer Intern | sde intern swe intern
Associate Software Engineer | ase
Member of Technical Staff | mts
Senior Member of Technical Staff | smts
Lead Software Engineer | tech lead
Technical Lead | tl tech lead
Software Architect | solution architect
Backend Engineer | backend developer back end java node python golang
Senior Backend Engineer
Frontend Engineer | frontend developer front end react angular vue ui engineer
Senior Frontend Engineer
Full Stack Engineer | fullstack developer full stack developer mern
Senior Full Stack Engineer
Mobile Engineer | mobile developer
Android Engineer | android developer kotlin
iOS Engineer | ios developer swift
React Native Developer | react native
Flutter Developer | flutter
Java Developer | java engineer
Python Developer | python engineer
Node.js Developer | nodejs developer node developer
.NET Developer | dotnet developer c# developer
Go Developer | golang developer
PHP Developer | laravel developer
Ruby on Rails Developer | rails developer ruby
Web Developer | web engineer
Embedded Software Engineer | embedded engineer firmware
Firmware Engineer
Game Developer | unity unreal
Blockchain Developer | web3 solidity
Engineering Manager | em eng manager
Senior Engineering Manager
Director of Engineering | engineering director
VP of Engineering | vp engineering
Head of Engineering
CTO | chief technology officer
Forward Deployed Engineer | fde
Solutions Engineer | presales
Solutions Architect | sa
Technical Support Engineer | tse support engineer
Application Support Engineer | l2 l3 support
Developer Advocate | devrel developer relations
## DevOps, cloud and security
DevOps Engineer | devops
Senior DevOps Engineer
Site Reliability Engineer | sre
Platform Engineer
Cloud Engineer | aws azure gcp
Cloud Architect
Infrastructure Engineer
Systems Engineer | sysadmin system administrator
Network Engineer
Release Engineer
Build Engineer
Security Engineer | infosec cyber security
Application Security Engineer | appsec
Security Analyst | soc analyst
Penetration Tester | pentester ethical hacker
Cloud Security Engineer
## Quality
QA Engineer | quality assurance tester testing
Senior QA Engineer
SDET | software development engineer in test test engineer
Automation Test Engineer | automation tester selenium
Manual Tester
QA Lead | test lead
QA Manager | test manager
Performance Test Engineer
## Data and AI
Data Engineer | de etl big data pipeline
Senior Data Engineer | sde data
Analytics Engineer
Big Data Engineer | hadoop spark
ETL Developer
Data Architect
Data Platform Engineer
Database Administrator | dba
Data Scientist | ds
Senior Data Scientist
Applied Scientist
Research Scientist
Machine Learning Engineer | ml engineer mle
Senior Machine Learning Engineer
MLOps Engineer
AI Engineer | artificial intelligence engineer
Generative AI Engineer | genai llm engineer
Prompt Engineer
NLP Engineer
Computer Vision Engineer
Data Analyst | analytics sql
Senior Data Analyst
Business Intelligence Analyst | bi analyst
BI Developer | power bi tableau
Business Analyst | ba
Senior Business Analyst
Product Data Analyst
Marketing Analyst
Financial Analyst | fp&a
Operations Analyst
Risk Analyst
Quantitative Analyst | quant
Data Governance Analyst
Head of Data | director of data
Chief Data Officer | cdo
## Design and creative
UX Designer | user experience designer ux
UI Designer | user interface designer ui
UI/UX Designer | ui ux
Product Designer | product design
Senior Product Designer
Interaction Designer
Visual Designer
Graphic Designer
Motion Designer | animator
Brand Designer
UX Researcher | user researcher
UX Writer | content designer
Design Lead | head of design
Creative Director
Video Editor
3D Artist
## Marketing and content
Marketing Manager
Digital Marketing Manager | digital marketing
Performance Marketing Manager | performance marketing ppc paid
Growth Manager | growth marketing growth hacker
Content Marketing Manager | content marketing
Content Writer | copywriter
Content Strategist
SEO Specialist | seo manager search engine optimization
SEM Specialist
Social Media Manager | social media
Email Marketing Manager | crm marketing
Brand Manager
Product Marketing Manager | pmm
Marketing Analyst
Marketing Operations Manager
Community Manager
PR Manager | public relations communications
Head of Marketing | marketing director
Chief Marketing Officer | cmo
Marketing Executive | marketing exec
Marketing Associate
Marketing Specialist
Marketing Coordinator
Marketing Lead
Associate Marketing Manager
Senior Marketing Manager | sr marketing manager
Associate Director Marketing | assoc director marketing
VP of Marketing | vp marketing
Digital Marketing Executive
Digital Marketing Specialist
Senior Digital Marketing Manager
Performance Marketing Executive
Performance Marketing Specialist
Paid Media Manager | paid media ppc paid social
Growth Marketing Manager
Senior Growth Manager
Demand Generation Manager | demand gen
Lifecycle Marketing Manager | retention marketing
CRM Manager | crm
Marketing Automation Manager | marketing automation hubspot
Brand Marketing Manager
Senior Brand Manager
Social Media Executive
Social Media Specialist
Influencer Marketing Manager | influencer
Content Marketing Specialist
Content Lead
Senior Content Writer
Senior Copywriter
Content Editor
SEO Executive
SEO Analyst
Senior SEO Manager
Field Marketing Manager
Event Marketing Manager | events manager
Partnerships Manager | partner marketing alliances
Marketing Communications Manager | marcom
Corporate Communications Manager
## Sales and business development
Sales Manager
Account Executive | ae
Senior Account Executive
Sales Development Representative | sdr
Business Development Representative | bdr
Business Development Manager | bd bdm
Inside Sales Executive
Enterprise Sales Manager
Key Account Manager | kam
Account Manager
Sales Engineer | presales
Regional Sales Manager
Sales Operations Manager | sales ops
Revenue Operations Manager | revops
Partnerships Manager | alliances
Channel Sales Manager
Head of Sales | sales director
## Customer success and support
Customer Success Manager | csm
Senior Customer Success Manager
Customer Support Executive | customer service
Customer Support Specialist
Technical Account Manager | tam
Implementation Manager | onboarding manager
Customer Experience Manager | cx
Support Team Lead
## Operations, supply chain and logistics
Operations Manager | ops
Senior Operations Manager
Business Operations Manager | bizops
Strategy and Operations Manager | strategy ops
Operations Executive
Supply Chain Manager | scm
Supply Chain Analyst
Logistics Manager
Logistics Coordinator
Procurement Manager | purchase manager sourcing
Warehouse Manager
Fleet Manager
Last Mile Operations Manager
City Operations Manager
Category Manager
Chief Operating Officer | coo
## Project and delivery
Project Manager | pm project mgr
Senior Project Manager
Delivery Manager
Scrum Master | agile coach
Agile Project Manager
IT Project Manager
PMO Manager | pmo
Engagement Manager
Implementation Consultant
## Consulting and strategy
Management Consultant | consultant
Strategy Consultant
Business Consultant
Associate Consultant
Strategy Manager
Corporate Strategy Manager
Chief of Staff
Technology Consultant
SAP Consultant | sap
Salesforce Developer | sfdc
Salesforce Administrator
ServiceNow Developer
## Finance and accounting
Finance Manager
Accountant | accounts executive
Senior Accountant
Chartered Accountant | ca
Financial Controller
Investment Analyst
Investment Banking Analyst | ib analyst
Equity Research Analyst
Credit Analyst
FP&A Manager | fpa
Audit Manager | auditor
Tax Manager
Treasury Manager
Finance Business Partner
Chief Financial Officer | cfo
## HR and people
HR Manager | human resources
HR Executive
HR Business Partner | hrbp
Senior HR Business Partner
Talent Acquisition Specialist | recruiter ta
Senior Recruiter
Technical Recruiter | it recruiter
Talent Acquisition Manager
HR Generalist
HR Operations Manager
Learning and Development Manager | l&d training
Compensation and Benefits Manager | c&b
People Operations Manager | people ops
Payroll Specialist
Head of HR | chro
## Legal, risk and compliance
Legal Counsel | lawyer advocate
Corporate Lawyer
Company Secretary | cs
Compliance Manager
Compliance Analyst
Risk Manager
Legal Operations Manager
Privacy Officer | dpo data protection
## Other business functions
Executive Assistant | ea
Administrative Assistant | admin executive
Office Manager
Technical Writer | documentation
Research Analyst
Policy Analyst
Public Policy Manager
Sustainability Manager | esg
Healthcare Analyst
Medical Coding Specialist
Teacher | educator
Instructional Designer
Content Moderator
Trust and Safety Analyst
Fraud Analyst
`;

export interface TitleEntry { title: string; aliases: string; group: string }

export const TITLES: TitleEntry[] = (() => {
  const out: TitleEntry[] = [];
  const seen = new Set<string>();
  let group = "";
  for (const line of RAW.split("\n")) {
    const l = line.trim();
    if (!l) continue;
    if (l.startsWith("## ")) { group = l.slice(3); continue; }
    const [title, aliases = ""] = l.split("|").map((x) => x.trim());
    const key = title.toLowerCase();
    if (seen.has(key)) continue; // a few titles belong to two groups; keep the first
    seen.add(key);
    out.push({ title, aliases, group });
  }
  return out;
})();

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#&./ ]+/g, " ").replace(/\s+/g, " ").trim();
const compact = (s: string) => norm(s).replace(/[ .\-/]/g, "");

/** True when the text is exactly a known title or one of its short forms (e.g. "SDE 2", "FDE"). */
export function canonicalTitle(text: string): string | null {
  const n = norm(text), c = compact(text);
  if (!n) return null;
  for (const t of TITLES) {
    if (norm(t.title) === n || compact(t.title) === c) return t.title;
  }
  for (const t of TITLES) {
    const names = t.aliases.split(/\s+/).filter(Boolean);
    // aliases are space separated words, so also test multi-word phrases against the whole alias text
    if (names.some((a) => compact(a) === c) || norm(t.aliases) === n) return t.title;
  }
  return null;
}

/** Titles matching what the person typed: starts-with first, then contains, then other names. */
export function searchTitles(query: string, limit = 60): TitleEntry[] {
  const q = norm(query);
  if (!q) return TITLES.slice(0, limit);
  const qc = compact(query);
  const scored: [number, TitleEntry][] = [];
  for (const t of TITLES) {
    const name = norm(t.title), al = norm(t.aliases);
    let s = -1;
    if (name === q || compact(t.title) === qc) s = 0;
    else if ((" " + al + " ").includes(" " + q + " ") || al.split(" ").some((a) => compact(a) === qc)) s = 0.5; // an exact short form, like "pm" or "sde 1"
    else if (name.startsWith(q)) s = 1;
    else if (name.split(" ").some((w) => w.startsWith(q))) s = 2;
    else if (name.includes(q) || compact(t.title).includes(qc)) s = 3;
    else if (q.length >= 3 && al.split(" ").some((a) => a.startsWith(q))) s = 4;
    else if (q.split(" ").every((w) => name.includes(w) || al.includes(w))) s = 5;
    if (s >= 0) scored.push([s, t]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].title.length - b[1].title.length).slice(0, limit).map(([, t]) => t);
}
