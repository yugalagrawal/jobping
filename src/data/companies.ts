/**
 * JobPing "Top 100 companies to apply to". Hand-picked and reviewed every week.
 * Figures are approximate bands from public information, not exact numbers. "na" = not publicly disclosed.
 * To update: edit this list (keep it at exactly 100), bump LIST_REVIEWED, push. Open-role counts refresh automatically.
 */
export type Region = "india" | "global";
export type Kind = "startup" | "scaleup" | "mnc" | "enterprise";
export type Size = "<100" | "100-500" | "500-5k" | "5k+";
export type Revenue = "<100cr" | "100-500cr" | "500-1000cr" | "1000cr+" | "na";
export type Flag = "p" | "w" | "h"; // p = top pay, w = good work-life balance, h = hiring actively
export type AtsRef = ["greenhouse" | "lever" | "ashby", string];

export interface Company {
  rank: number;
  name: string;
  region: Region;
  kind: Kind;
  size: Size;
  revenue: Revenue;
  sector: string;
  line: string;
  domain: string;
  flags: Flag[];
  ats?: AtsRef;
}

export const LIST_REVIEWED = "2026-11-27";

const f = (s: string) => s.split("").filter(Boolean) as Flag[];
type Row = [string, Region, Kind, Size, Revenue, string, string, string, string, AtsRef?];

const ROWS: Row[] = [
  // ---- India ----
  ["Zerodha", "india", "scaleup", "500-5k", "1000cr+", "Fintech", "India's largest stockbroker. Profitable and low-drama, with a famously small, calm team.", "zerodha.com", "w"],
  ["Razorpay", "india", "scaleup", "500-5k", "1000cr+", "Fintech", "Payments and banking tools for Indian businesses. High product and engineering bar, top-of-market pay.", "razorpay.com", "ph"],
  ["Groww", "india", "scaleup", "500-5k", "1000cr+", "Fintech", "Investing app for first-time investors. Product-led and growing fast.", "groww.in", "ph", ["greenhouse", "groww"]],
  ["CRED", "india", "scaleup", "500-5k", "1000cr+", "Fintech", "Rewards and credit app for creditworthy Indians. Design-obsessed, pays well, high bar.", "cred.club", "p", ["lever", "cred"]],
  ["Meesho", "india", "scaleup", "500-5k", "1000cr+", "E-commerce", "Value e-commerce marketplace built for small-town India. Big scale, strong product culture.", "meesho.com", "ph", ["lever", "meesho"]],
  ["PhonePe", "india", "scaleup", "5k+", "1000cr+", "Fintech", "UPI leader with payments, insurance and wealth. Large tech team and strong pay.", "phonepe.com", "ph"],
  ["Flipkart", "india", "scaleup", "5k+", "1000cr+", "E-commerce", "India's e-commerce giant, Walmart-owned. Huge-scale problems and strong pay.", "flipkart.com", "ph"],
  ["Swiggy", "india", "scaleup", "5k+", "1000cr+", "Consumer", "Food and quick-commerce delivery. Fast-paced, with a lot of hiring.", "swiggy.com", "ph"],
  ["Eternal (Zomato)", "india", "scaleup", "5k+", "1000cr+", "Consumer", "Parent of Zomato, Blinkit and District. High ownership and fast growth.", "zomato.com", "ph"],
  ["Zepto", "india", "startup", "5k+", "1000cr+", "Quick commerce", "10-minute grocery delivery. Hypergrowth, intense pace, big hiring.", "zeptonow.com", "ph"],
  ["Postman", "india", "scaleup", "500-5k", "na", "Developer tools", "API platform used by developers worldwide. Bengaluru-founded with a flexible culture.", "postman.com", "pw"],
  ["Freshworks", "india", "scaleup", "500-5k", "1000cr+", "SaaS", "Chennai-born, Nasdaq-listed software for support and sales. Solid product culture.", "freshworks.com", "pw", ["lever", "freshworks"]],
  ["Zoho", "india", "enterprise", "5k+", "1000cr+", "Software", "Bootstrapped software giant from Chennai. Stable, long tenures and a calmer pace.", "zoho.com", "w"],
  ["BrowserStack", "india", "scaleup", "500-5k", "1000cr+", "Developer tools", "Testing platform for developers worldwide. Profitable with global customers.", "browserstack.com", "pw"],
  ["Atlan", "india", "startup", "100-500", "na", "Data", "Data collaboration platform. High bar, remote-friendly and fast-growing.", "atlan.com", "ph", ["ashby", "atlan"]],
  ["Chargebee", "india", "scaleup", "500-5k", "na", "SaaS", "Subscription billing software with global customers and Chennai roots.", "chargebee.com", "p"],
  ["Rapido", "india", "startup", "500-5k", "na", "Mobility", "Bike-taxi and ride app. Fast growth and lean teams.", "rapido.bike", "h"],
  ["Delhivery", "india", "scaleup", "5k+", "1000cr+", "Logistics", "One of India's largest logistics networks. Hires widely across tech and operations.", "delhivery.com", "h"],
  ["Porter", "india", "startup", "500-5k", "na", "Logistics", "Intra-city goods transport marketplace. Product-led logistics.", "porter.in", "h", ["greenhouse", "porter"]],
  ["Shiprocket", "india", "startup", "500-5k", "na", "Logistics", "Shipping and e-commerce enablement for online sellers.", "shiprocket.in", "h"],
  ["Juspay", "india", "scaleup", "500-5k", "na", "Fintech", "Payments infrastructure behind many large Indian apps. Strong engineering culture.", "juspay.in", "p"],
  ["Dream Sports", "india", "scaleup", "500-5k", "1000cr+", "Sports tech", "Parent of Dream11 and FanCode. Profitable, with strong pay.", "dreamsports.group", "p"],
  ["InMobi", "india", "scaleup", "500-5k", "1000cr+", "Ad tech", "Mobile advertising platform founded in Bengaluru.", "inmobi.com", "", ["greenhouse", "inmobi"]],
  ["Nykaa", "india", "scaleup", "5k+", "1000cr+", "E-commerce", "Beauty and fashion e-commerce, publicly listed.", "nykaa.com", "h"],
  ["Lenskart", "india", "scaleup", "5k+", "1000cr+", "Retail tech", "Eyewear retailer with a large tech-driven supply chain.", "lenskart.com", "h"],
  ["Urban Company", "india", "scaleup", "500-5k", "1000cr+", "Marketplace", "Home services marketplace with a product-led culture.", "urbancompany.com", "h"],
  ["Zeta", "india", "scaleup", "500-5k", "na", "Fintech", "Banking technology for card issuers. Strong engineering team.", "zeta.tech", "p", ["lever", "zeta"]],
  ["Pine Labs", "india", "scaleup", "500-5k", "1000cr+", "Fintech", "Merchant payments and point-of-sale platform.", "pinelabs.com", ""],
  ["Sprinklr", "india", "scaleup", "500-5k", "1000cr+", "SaaS", "Customer experience platform with a large India engineering base.", "sprinklr.com", "ph"],
  ["PhysicsWallah", "india", "scaleup", "5k+", "1000cr+", "Edtech", "Affordable test-prep platform with a huge student base.", "pw.live", "h"],
  ["Thoughtworks", "india", "mnc", "5k+", "1000cr+", "Consulting", "Global tech consultancy known for engineering practices and a calm culture.", "thoughtworks.com", "w"],
  ["Atlassian", "india", "mnc", "5k+", "1000cr+", "Software", "Jira and Confluence maker with a Bengaluru presence. Strong benefits and culture.", "atlassian.com", "pw"],
  ["Adobe", "india", "mnc", "5k+", "1000cr+", "Software", "Creative and document software with large teams in Noida and Bengaluru.", "adobe.com", "pw"],
  ["Intuit", "india", "mnc", "5k+", "1000cr+", "Fintech software", "TurboTax and QuickBooks maker with a Bengaluru hub. Strong culture.", "intuit.com", "pw"],
  ["Google", "india", "mnc", "5k+", "1000cr+", "Technology", "Search, Cloud and Android. Top pay and large India engineering teams.", "google.com", "pwh"],
  ["Microsoft", "india", "mnc", "5k+", "1000cr+", "Technology", "Windows, Azure and Office, with large centers in Hyderabad and Bengaluru. Balanced culture.", "microsoft.com", "pwh"],
  ["Amazon", "india", "mnc", "5k+", "1000cr+", "Technology", "E-commerce and AWS. Hires at huge volume, with a demanding pace.", "amazon.jobs", "ph"],
  ["Goldman Sachs", "india", "mnc", "5k+", "1000cr+", "Finance", "Investment bank with a large engineering team in Bengaluru.", "goldmansachs.com", "p"],
  ["Walmart Global Tech", "india", "mnc", "5k+", "1000cr+", "Retail tech", "Walmart's technology arm, with big teams in Bengaluru and Chennai.", "tech.walmart.com", "ph"],
  ["Uber", "india", "mnc", "5k+", "1000cr+", "Mobility", "Rides and delivery, with major engineering centers in India.", "uber.com", "p"],
  ["Salesforce", "india", "mnc", "5k+", "1000cr+", "Software", "CRM leader with large Hyderabad and Bengaluru offices. Known for good benefits.", "salesforce.com", "pw"],
  ["SAP", "india", "mnc", "5k+", "1000cr+", "Enterprise software", "Enterprise software giant with large R&D centers in India.", "sap.com", "w"],
  ["NVIDIA", "india", "mnc", "5k+", "1000cr+", "AI hardware", "GPUs and AI computing, with growing teams in India.", "nvidia.com", "p"],
  ["Visa", "india", "mnc", "5k+", "1000cr+", "Payments", "Global payments network with a technology hub in Bengaluru.", "visa.com", "pw"],
  ["Cashfree Payments", "india", "scaleup", "500-5k", "na", "Fintech", "Payments and payouts for Indian businesses, based in Bengaluru.", "cashfree.com", ""],
  ["Sarvam AI", "india", "startup", "100-500", "na", "AI", "Bengaluru AI lab building models for Indian languages.", "sarvam.ai", "", ["ashby", "sarvam"]],
  ["Cisco", "india", "mnc", "5k+", "1000cr+", "Networking", "Networking and security leader with a large Bengaluru campus. Known for stable, balanced work.", "cisco.com", "w"],
  ["Oracle", "india", "mnc", "5k+", "1000cr+", "Software", "Database and cloud giant with big development centers in Bengaluru and Hyderabad.", "oracle.com", "h"],
  ["Qualcomm", "india", "mnc", "5k+", "1000cr+", "Semiconductors", "Chips and wireless technology, with large R&D teams in Hyderabad and Bengaluru.", "qualcomm.com", "p"],
  ["JPMorgan Chase", "india", "mnc", "5k+", "1000cr+", "Finance", "Global bank with very large technology teams in Bengaluru, Mumbai and Hyderabad.", "jpmorganchase.com", "ph"],
  ["Morgan Stanley", "india", "mnc", "5k+", "1000cr+", "Finance", "Investment bank with large technology teams in Mumbai and Bengaluru.", "morganstanley.com", "p"],
  ["American Express", "india", "mnc", "5k+", "1000cr+", "Finance", "Cards and payments company with big technology and analytics teams in India.", "americanexpress.com", "p"],
  ["Mastercard", "india", "mnc", "5k+", "1000cr+", "Payments", "Global payments network with technology hubs in India.", "mastercard.com", "p"],
  ["PayPal", "india", "mnc", "5k+", "1000cr+", "Payments", "Online payments leader with major technology centers in Chennai and Bengaluru.", "paypal.com", "p"],
  ["ServiceNow", "india", "mnc", "5k+", "1000cr+", "Enterprise software", "Workflow platform with large engineering teams in Hyderabad and Bengaluru.", "servicenow.com", "p"],
  // ---- Global ----
  ["Stripe", "global", "scaleup", "5k+", "1000cr+", "Fintech", "Payments infrastructure for the internet. Top pay and a very high bar.", "stripe.com", "p", ["greenhouse", "stripe"]],
  ["Vercel", "global", "startup", "500-5k", "na", "Developer tools", "The frontend cloud behind Next.js.", "vercel.com", "p", ["greenhouse", "vercel"]],
  ["GitLab", "global", "scaleup", "500-5k", "1000cr+", "DevOps", "All-remote DevSecOps platform. Transparent, async-first culture.", "gitlab.com", "w", ["greenhouse", "gitlab"]],
  ["Notion", "global", "scaleup", "500-5k", "na", "Productivity", "Docs, wikis and projects in one tool.", "notion.so", "", ["ashby", "notion"]],
  ["Figma", "global", "scaleup", "500-5k", "1000cr+", "Design", "Collaborative design tool used by product teams everywhere.", "figma.com", "p", ["greenhouse", "figma"]],
  ["Linear", "global", "startup", "100-500", "na", "Developer tools", "Issue tracking for software teams. Small, high-craft team.", "linear.app", "w", ["ashby", "linear"]],
  ["Supabase", "global", "startup", "100-500", "na", "Developer tools", "Open-source Postgres backend platform. Remote-first.", "supabase.com", "w", ["ashby", "supabase"]],
  ["Databricks", "global", "scaleup", "5k+", "1000cr+", "Data & AI", "Data and AI platform with an R&D hub in Bengaluru.", "databricks.com", "ph", ["greenhouse", "databricks"]],
  ["Datadog", "global", "scaleup", "5k+", "1000cr+", "Observability", "Monitoring and security for cloud applications.", "datadoghq.com", "p", ["greenhouse", "datadog"]],
  ["Cloudflare", "global", "scaleup", "5k+", "1000cr+", "Infrastructure", "Network, security and developer platform that runs a large part of the internet.", "cloudflare.com", "p", ["greenhouse", "cloudflare"]],
  ["Canva", "global", "scaleup", "5k+", "1000cr+", "Design", "Design for everyone. Known for a friendly culture.", "canva.com", "w"],
  ["Shopify", "global", "scaleup", "5k+", "1000cr+", "E-commerce", "Commerce platform for millions of merchants. Remote-first.", "shopify.com", "p"],
  ["Spotify", "global", "scaleup", "5k+", "1000cr+", "Media", "Music streaming with a flexible work-from-anywhere policy.", "spotify.com", "w"],
  ["Wise", "global", "scaleup", "5k+", "1000cr+", "Fintech", "International money transfers at fair rates.", "wise.com", "w", ["greenhouse", "wise"]],
  ["Revolut", "global", "scaleup", "5k+", "1000cr+", "Fintech", "Global digital bank growing in many markets.", "revolut.com", "ph"],
  ["Monzo", "global", "scaleup", "500-5k", "1000cr+", "Fintech", "UK digital bank with a loved consumer app.", "monzo.com", "w", ["greenhouse", "monzo"]],
  ["Deel", "global", "scaleup", "500-5k", "na", "HR tech", "Global payroll and hiring platform. Hires remotely, including from India.", "deel.com", "ph", ["ashby", "deel"]],
  ["Remote", "global", "scaleup", "500-5k", "na", "HR tech", "Global HR and payroll. Remote-first company.", "remote.com", "w", ["greenhouse", "remote"]],
  ["Zapier", "global", "scaleup", "100-500", "na", "Automation", "Workflow automation tools. Fully remote company.", "zapier.com", "w", ["ashby", "zapier"]],
  ["Automattic", "global", "scaleup", "500-5k", "1000cr+", "Software", "WordPress.com and WooCommerce. Fully distributed team.", "automattic.com", "w"],
  ["Airbnb", "global", "scaleup", "5k+", "1000cr+", "Travel", "Travel marketplace with a live-and-work-anywhere policy.", "airbnb.com", "pw"],
  ["Anthropic", "global", "startup", "500-5k", "na", "AI", "AI safety company and maker of Claude.", "anthropic.com", "ph", ["greenhouse", "anthropic"]],
  ["OpenAI", "global", "startup", "500-5k", "na", "AI", "Maker of ChatGPT and frontier AI models.", "openai.com", "ph", ["ashby", "openai"]],
  ["Cohere", "global", "startup", "500-5k", "na", "AI", "Enterprise-focused AI language models.", "cohere.com", "", ["ashby", "cohere"]],
  ["Mistral AI", "global", "startup", "100-500", "na", "AI", "European AI model lab with open-weight models.", "mistral.ai", ""],
  ["Perplexity", "global", "startup", "100-500", "na", "AI", "AI-powered answer engine.", "perplexity.ai", "", ["ashby", "perplexity"]],
  ["Hugging Face", "global", "startup", "100-500", "na", "AI", "Open-source hub for AI models. Remote-friendly.", "huggingface.co", "w"],
  ["Snowflake", "global", "scaleup", "5k+", "1000cr+", "Data cloud", "Cloud data platform used by large enterprises.", "snowflake.com", "p", ["ashby", "snowflake"]],
  ["MongoDB", "global", "scaleup", "5k+", "1000cr+", "Databases", "Popular document database company with India offices.", "mongodb.com", "p", ["greenhouse", "mongodb"]],
  ["Elastic", "global", "scaleup", "500-5k", "1000cr+", "Search", "Search and observability company with a distributed workforce.", "elastic.co", "w", ["greenhouse", "elastic"]],
  ["Twilio", "global", "scaleup", "5k+", "1000cr+", "Communications", "APIs for messaging, voice and email.", "twilio.com", "p", ["greenhouse", "twilio"]],
  ["Okta", "global", "scaleup", "5k+", "1000cr+", "Security", "Identity and access management, with R&D in Bengaluru.", "okta.com", "p", ["greenhouse", "okta"]],
  ["Coinbase", "global", "scaleup", "500-5k", "1000cr+", "Crypto", "Crypto exchange and remote-first company.", "coinbase.com", "p", ["greenhouse", "coinbase"]],
  ["Ramp", "global", "startup", "500-5k", "na", "Fintech", "Corporate cards and spend management.", "ramp.com", "p", ["greenhouse", "ramp"]],
  ["Brex", "global", "scaleup", "500-5k", "na", "Fintech", "Cards and spend management for companies.", "brex.com", "p", ["greenhouse", "brex"]],
  ["Gusto", "global", "scaleup", "500-5k", "1000cr+", "HR tech", "Payroll and benefits for small businesses.", "gusto.com", "w", ["greenhouse", "gusto"]],
  ["Fivetran", "global", "scaleup", "500-5k", "na", "Data", "Automated data pipelines, with an office in Bengaluru.", "fivetran.com", "", ["greenhouse", "fivetran"]],
  ["Airbyte", "global", "startup", "100-500", "na", "Data", "Open-source data integration platform.", "airbyte.com", "w", ["ashby", "airbyte"]],
  ["Confluent", "global", "scaleup", "500-5k", "1000cr+", "Data streaming", "Data streaming platform built on Apache Kafka.", "confluent.io", "", ["ashby", "confluent"]],
  ["37signals", "global", "startup", "<100", "na", "Software", "Maker of Basecamp and HEY. Small, profitable and known for calm.", "37signals.com", "w"],
  ["Harvey", "global", "startup", "100-500", "na", "Legal AI", "AI assistant for law firms and legal teams.", "harvey.ai", "p", ["ashby", "harvey"]],
  ["PostHog", "global", "startup", "100-500", "na", "Developer tools", "Open-source product analytics. Fully remote with a transparent culture.", "posthog.com", "w", ["ashby", "posthog"]],
  ["Grafana Labs", "global", "scaleup", "500-5k", "na", "Observability", "Open-source observability company. Remote-first.", "grafana.com", "w", ["greenhouse", "grafanalabs"]],
  ["Toptal", "global", "scaleup", "500-5k", "na", "Marketplace", "Network of freelance talent. Fully remote company that hires worldwide.", "toptal.com", "", ["lever", "toptal"]],
  ["Rippling", "global", "scaleup", "500-5k", "na", "HR tech", "Workforce management platform with a Bengaluru office. Fast-growing.", "rippling.com", "ph"],
];

export const COMPANIES_TOP100: Company[] = ROWS.map((r, i) => ({
  rank: i + 1, name: r[0], region: r[1], kind: r[2], size: r[3], revenue: r[4], sector: r[5], line: r[6], domain: r[7], flags: f(r[8]), ats: r[9],
}));

export const KIND_LABEL: Record<Kind, string> = { startup: "Startup", scaleup: "Scale-up", mnc: "MNC", enterprise: "Indian enterprise" };
export const SIZE_LABEL: Record<Size, string> = { "<100": "Under 100", "100-500": "100–500", "500-5k": "500–5,000", "5k+": "5,000+" };
export const REVENUE_LABEL: Record<Revenue, string> = { "<100cr": "Under ₹100 cr", "100-500cr": "₹100–500 cr", "500-1000cr": "₹500–1,000 cr", "1000cr+": "₹1,000 cr+", na: "Not disclosed" };

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "");
const BY_NAME = new Map(COMPANIES_TOP100.map((c) => [norm(c.name), c]));
/** Looks up a listed company by job-board company name ("Meesho", "Remote.com"…). Unknown companies return undefined. */
export const findCompany = (name: string) => BY_NAME.get(norm(name)) ?? BY_NAME.get(norm(name.replace(/\.com$/i, "")));
