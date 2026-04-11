import type {
  DiscoveredCompany,
  DiscoveredContact,
  LeadGenStats,
  ProspectCSV,
  SavedProspect,
  SocialLead,
} from "@/lib/api/agents";

/** Use when the agents API is unreachable so demo mode can still show filled stat chips. */
export const EMPTY_LEAD_GEN_STATS: LeadGenStats = {
  total_social_leads: 0,
  high_intent_leads: 0,
  total_companies: 0,
  target_companies: 0,
  total_contacts: 0,
  contacts_with_email: 0,
};

/** Dashboard stat keys used by DashboardContent + pipeline. */
export const DEMO_DASHBOARD_STATS: Record<string, number> = {
  leads_discovered: 128,
  emails_generated: 54,
  linkedin_messages_generated: 41,
  meetings_scheduled: 12,
  intent_signals_found: 67,
  active_campaigns: 5,
  pipeline_prospecting: 42,
  pipeline_contacted: 28,
  pipeline_qualified: 19,
  pipeline_meeting_set: 11,
  pipeline_closed: 4,
};

export const DEMO_ACTIVITY: Array<Record<string, string>> = [
  { event_type: "lead", summary: "12 finance contacts discovered for Riverstone Logistics", timestamp: new Date(Date.now() - 9 * 60 * 1000).toISOString() },
  { event_type: "email", summary: "Outreach draft generated for CFO at Northwind Health", timestamp: new Date(Date.now() - 52 * 60 * 1000).toISOString() },
  { event_type: "linkedin", summary: "Connection note created for VP Finance @ Contoso Ltd", timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() },
  { event_type: "intent", summary: "High-intent Reddit thread: “NetSuite AR automation recommendations”", timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString() },
  { event_type: "meeting", summary: "Discovery call completed — sample minutes saved to workspace", timestamp: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString() },
  { event_type: "campaign", summary: "Q2 receivables pilot sequence: 18 prospects in progress", timestamp: new Date(Date.now() - 50 * 60 * 60 * 1000).toISOString() },
];

export function demoLeadGenStatsFallback(base: LeadGenStats | null): LeadGenStats | null {
  if (!base) return null;
  const sum =
    base.total_companies +
    base.total_contacts +
    base.total_social_leads +
    base.high_intent_leads;
  if (sum > 0) return base;
  return {
    ...base,
    total_companies: 12,
    target_companies: 5,
    total_contacts: 48,
    contacts_with_email: 36,
    total_social_leads: 24,
    high_intent_leads: 6,
  };
}

export function getDemoDiscoveredCompanies(): DiscoveredCompany[] {
  return [
    {
      name: "Contoso Ltd",
      domain: "contoso.example",
      industry: "Manufacturing",
      employee_count: 1200,
      employee_range: "1K-5K",
      headquarters_city: "Chicago",
      headquarters_state: "IL",
      headquarters_country: "USA",
      linkedin_url: "https://linkedin.com/company/contoso-example",
      is_target_profile: true,
      target_score: 0.88,
    },
    {
      name: "Northwind Health",
      domain: "northwind-health.example",
      industry: "Healthcare",
      employee_count: 420,
      employee_range: "201-1000",
      headquarters_city: "Austin",
      headquarters_state: "TX",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.82,
    },
    {
      name: "Fabrikam Financial",
      domain: "fabrikam.example",
      industry: "Financial Services",
      employee_count: 8900,
      employee_range: "5K+",
      headquarters_city: "New York",
      headquarters_state: "NY",
      headquarters_country: "USA",
      is_target_profile: false,
      target_score: 0.61,
    },
    {
      name: "Adventure Works Retail",
      domain: "adventureworks.example",
      industry: "Retail",
      employee_count: 210,
      employee_range: "201-1000",
      headquarters_city: "Seattle",
      headquarters_state: "WA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.79,
    },
    {
      name: "Bright Mind Enrichment",
      domain: "brightmindenrichment.org",
      industry: "Education Technology",
      employee_count: 85,
      employee_range: "51-200",
      headquarters_city: "San Jose",
      headquarters_state: "CA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.84,
    },
    {
      name: "Cisco",
      domain: "cisco.com",
      industry: "Networking & IT",
      employee_count: 80000,
      employee_range: "5K+",
      headquarters_city: "San Jose",
      headquarters_state: "CA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.72,
    },
    {
      name: "Lumen Labs",
      domain: "lumenlabs.example",
      industry: "Technology",
      employee_count: 120,
      employee_range: "51-200",
      headquarters_city: "Denver",
      headquarters_state: "CO",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.8,
    },
    {
      name: "Stripe",
      domain: "stripe.com",
      industry: "Payments",
      employee_count: 8000,
      employee_range: "5K+",
      headquarters_city: "South San Francisco",
      headquarters_state: "CA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.76,
    },
    {
      name: "Microsoft",
      domain: "microsoft.com",
      industry: "Software",
      employee_count: 200000,
      employee_range: "5K+",
      headquarters_city: "Redmond",
      headquarters_state: "WA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.7,
    },
    {
      name: "Databricks",
      domain: "databricks.com",
      industry: "Data & AI",
      employee_count: 6000,
      employee_range: "5K+",
      headquarters_city: "San Francisco",
      headquarters_state: "CA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.78,
    },
    {
      name: "Salesforce",
      domain: "salesforce.com",
      industry: "CRM & Cloud",
      employee_count: 70000,
      employee_range: "5K+",
      headquarters_city: "San Francisco",
      headquarters_state: "CA",
      headquarters_country: "USA",
      is_target_profile: true,
      target_score: 0.71,
    },
  ];
}

export function getDemoDiscoveredContacts(): DiscoveredContact[] {
  return [
    {
      company_name: "Bright Mind Enrichment",
      company_domain: "brightmindenrichment.org",
      full_name: "Nikhil",
      title: "Founder",
      email: "nikhilkotha@brightmindenrichment.org",
      seniority_level: "C-Level",
      linkedin_url: "https://linkedin.com/in/nikhil-kotha",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Cisco",
      company_domain: "cisco.com",
      full_name: "Ravi",
      title: "Manager",
      seniority_level: "Manager",
      linkedin_url: "https://linkedin.com/in/ravi-demo-cisco",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Contoso Ltd",
      company_domain: "contoso.example",
      full_name: "Priya",
      title: "Finance Lead",
      email: "priya.r@contoso.example",
      seniority_level: "Manager",
      linkedin_url: "https://linkedin.com/in/priya-r-demo",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Stripe",
      company_domain: "stripe.com",
      full_name: "Neha",
      title: "Director",
      seniority_level: "Director",
      linkedin_url: "https://linkedin.com/in/neha-demo-stripe",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Northwind Health",
      company_domain: "northwind-health.example",
      full_name: "Alex",
      title: "Analyst",
      email: "alex.rivera@northwind-health.example",
      seniority_level: "IC",
      linkedin_url: "https://linkedin.com/in/alex-rivera-demo",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Microsoft",
      company_domain: "microsoft.com",
      full_name: "Karthik",
      title: "Senior PM",
      email: undefined,
      seniority_level: "Manager",
      linkedin_url: "https://linkedin.com/in/karthik-demo-ms",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Fabrikam Financial",
      company_domain: "fabrikam.example",
      full_name: "Sara",
      title: "VP Treasury",
      email: "sara.j@fabrikam.example",
      seniority_level: "VP",
      linkedin_url: "https://linkedin.com/in/sara-j-demo",
      discovered_at: new Date().toISOString(),
    },
    {
      company_name: "Databricks",
      company_domain: "databricks.com",
      full_name: "Anika",
      title: "Head of FP&A",
      seniority_level: "Director",
      linkedin_url: "https://linkedin.com/in/anika-demo-db",
      discovered_at: new Date().toISOString(),
    },
  ];
}

const _DEMO_SOCIAL_DISCOVERED_AT = new Date().toISOString();

/** Frozen sample intent posts for the Intent Signals page (count exported for UI labels). */
export const DEMO_SOCIAL_LEADS_SAMPLE: SocialLead[] = [
    {
      id: "demo-tw-1",
      platform: "twitter",
      url: "https://twitter.com/example/status/0000000000000000001",
      author_username: "finops_daily",
      author_display_name: "FinOps Daily",
      author_company: "Independent",
      title: "Anyone solved cash application at scale in NetSuite?",
      text: "We're hitting 70% auto-match and the rest is manual emails + PDFs. Evaluating vendors for AR automation and better remittance capture. Budget approved for pilot this quarter.",
      text_excerpt: "Evaluating vendors for AR automation…",
      intent_score: 0.86,
      intent_level: "high",
      intent_keywords_matched: ["NetSuite", "pilot", "budget"],
      product_keywords_matched: ["cash application", "AR automation"],
      reason_for_relevance: "Explicit evaluation intent and timing (pilot this quarter).",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-reddit-1",
      platform: "reddit",
      url: "https://reddit.com/r/Netsuite/comments/demo123",
      author_username: "ar_manager_sf",
      title: "Best practices for deduping customer remittance emails?",
      text: "Team of 6 processing 15k payments/mo. Duplicates and partials are killing us. CFO wants a dashboard by next month.",
      intent_score: 0.72,
      intent_level: "medium",
      intent_keywords_matched: ["CFO", "dashboard"],
      product_keywords_matched: ["remittance", "payments"],
      reason_for_relevance: "Operational pain + executive deadline suggests active project.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-forum-1",
      platform: "forum",
      url: "https://example.com/forums/finance/thread-demo",
      author_username: "treasury_kim",
      author_company: "Fabrikam Financial",
      title: "RFP timeline for treasury workstation upgrade",
      text: "Issuing RFP in 3 weeks. Need SSO, audit trails, and ERP connectors. References from similar mid-market banks appreciated.",
      intent_score: 0.91,
      intent_level: "high",
      intent_keywords_matched: ["RFP", "SSO", "audit"],
      product_keywords_matched: ["ERP connectors"],
      reason_for_relevance: "RFP with concrete requirements and timeline.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-tw-2",
      platform: "twitter",
      url: "https://twitter.com/example/status/0000000000000000002",
      author_username: "ap_treasury",
      author_display_name: "Alex · Treasury",
      author_company: "Adventure Works Retail",
      title: "Looking for collections automation that plays nice with Workday",
      text: "Our dunning is mostly spreadsheets. Need something that can segment by risk and sync status back to ERP. Kickoff target is next month.",
      text_excerpt: "Collections automation + Workday…",
      intent_score: 0.68,
      intent_level: "medium",
      intent_keywords_matched: ["automation", "Workday", "kickoff"],
      product_keywords_matched: ["collections", "ERP"],
      reason_for_relevance: "Clear tooling search with ERP named and timeline.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-reddit-2",
      platform: "reddit",
      url: "https://reddit.com/r/accounting/comments/demo456",
      author_username: "cpa_morgan",
      title: "How are you automating vendor statement reconciliations?",
      text: "Mid-size manufacturer, 400+ vendors. Statement recs eat two FTEs. Evaluating bots vs platform—what actually worked?",
      intent_score: 0.79,
      intent_level: "high",
      intent_keywords_matched: ["evaluating", "automation"],
      product_keywords_matched: ["reconciliation", "vendor"],
      reason_for_relevance: "Headcount pain + active evaluation framing.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-forum-2",
      platform: "forum",
      url: "https://example.com/forums/treasury/thread-demo-2",
      author_username: "liquidity_lisa",
      author_company: "Wide World Importers",
      author_title: "Assistant Treasurer",
      title: "Cash forecasting tool — must support multi-entity FX",
      text: "Rolling 13-week cash forecast in Excel is breaking. Need multi-entity, FX, and bank feed validation. Demo slots open next week.",
      intent_score: 0.84,
      intent_level: "high",
      intent_keywords_matched: ["demo", "multi-entity", "FX"],
      product_keywords_matched: ["cash forecast", "bank feed"],
      reason_for_relevance: "Demo intent and structural requirements listed.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-tw-3",
      platform: "twitter",
      url: "https://twitter.com/example/status/0000000000000000003",
      author_username: "finance_ops_jo",
      author_company: "Litware Inc",
      title: "Chargeback volume doubled — need dispute workflow advice",
      text: "B2B marketplace. Chargebacks spiked after policy change. Need workflow + reporting; legal wants an audit trail. Open to vendor intros.",
      intent_score: 0.58,
      intent_level: "medium",
      intent_keywords_matched: ["workflow", "audit"],
      product_keywords_matched: ["disputes", "reporting"],
      reason_for_relevance: "Operational spike with compliance and vendor openness.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
    {
      id: "demo-reddit-3",
      platform: "reddit",
      url: "https://reddit.com/r/fpanda/comments/demo789",
      author_username: "fpna_diego",
      title: "DSO up 12 days YoY — board asking for AR initiative",
      text: "SaaS, $40M ARR. Board wants AR reduction plan in 30 days. Considering outsourcing vs software for collections cadence and risk scoring.",
      intent_score: 0.93,
      intent_level: "high",
      intent_keywords_matched: ["board", "30 days", "DSO"],
      product_keywords_matched: ["collections", "risk scoring"],
      reason_for_relevance: "Executive pressure and hard deadline.",
      discovered_at: _DEMO_SOCIAL_DISCOVERED_AT,
    },
];

export const DEMO_SOCIAL_SAMPLE_COUNT = DEMO_SOCIAL_LEADS_SAMPLE.length;

export function getDemoSocialLeads(): SocialLead[] {
  return DEMO_SOCIAL_LEADS_SAMPLE;
}

/**
 * Demo prospects shaped for ProspectList: subtitle is `email` when set, else `title @ company`.
 * Matches real usage (e.g. first name + email, or first name + role @ employer with no email).
 */
const DEMO_PROSPECT_BULK_ROWS: Array<ProspectCSV & { source?: string }> = [
  {
    name: "Nikhil",
    email: "nikhilkotha@brightmindenrichment.org",
    company: "Bright Mind Enrichment",
    title: "Founder",
    industry: "Education Technology",
    linkedin_url: "https://linkedin.com/in/nikhil-kotha",
    source: "demo_seed",
  },
  {
    name: "Ravi",
    company: "Cisco",
    title: "Manager",
    industry: "Technology",
    linkedin_url: "https://linkedin.com/in/ravi-demo-cisco",
    source: "demo_seed",
  },
  {
    name: "Priya",
    email: "priya.r@contoso.example",
    company: "Contoso Ltd",
    title: "Finance Lead",
    industry: "Manufacturing",
    linkedin_url: "https://linkedin.com/in/priya-r-demo",
    source: "demo_seed",
  },
  {
    name: "Neha",
    company: "Stripe",
    title: "Director",
    industry: "Payments",
    linkedin_url: "https://linkedin.com/in/neha-demo-stripe",
    source: "demo_seed",
  },
  {
    name: "Alex",
    email: "alex.rivera@northwind-health.example",
    company: "Northwind Health",
    title: "Analyst",
    industry: "Healthcare",
    linkedin_url: "https://linkedin.com/in/alex-rivera-demo",
    source: "demo_seed",
  },
  {
    name: "Karthik",
    company: "Microsoft",
    title: "Senior PM",
    industry: "Software",
    linkedin_url: "https://linkedin.com/in/karthik-demo-ms",
    source: "demo_seed",
  },
  {
    name: "Sara",
    email: "sara.j@fabrikam.example",
    company: "Fabrikam Financial",
    title: "VP Treasury",
    industry: "Financial Services",
    linkedin_url: "https://linkedin.com/in/sara-j-demo",
    source: "demo_seed",
  },
  {
    name: "Anika",
    company: "Databricks",
    title: "Head of FP&A",
    industry: "Software",
    linkedin_url: "https://linkedin.com/in/anika-demo-db",
    source: "demo_seed",
  },
  {
    name: "Jamie",
    email: "jamie.t@adventureworks.example",
    company: "Adventure Works Retail",
    title: "Merchandising Lead",
    industry: "Retail",
    linkedin_url: "https://linkedin.com/in/jamie-t-demo",
    source: "demo_seed",
  },
  {
    name: "Dev",
    company: "Salesforce",
    title: "Solutions Engineer",
    industry: "Software",
    linkedin_url: "https://linkedin.com/in/dev-demo-sf",
    source: "demo_seed",
  },
  {
    name: "Maya",
    email: "maya.k@lumenlabs.example",
    company: "Lumen Labs",
    title: "Operations",
    industry: "Technology",
    linkedin_url: "https://linkedin.com/in/maya-k-demo",
    source: "demo_seed",
  },
  {
    name: "Chris",
    email: "chris.m@northwind-health.example",
    company: "Northwind Health",
    title: "CFO",
    industry: "Healthcare",
    linkedin_url: "https://linkedin.com/in/chris-m-demo",
    source: "demo_seed",
  },
];

export const DEMO_PROSPECT_BULK_COUNT = DEMO_PROSPECT_BULK_ROWS.length;

export function getDemoProspectBulkRows(): Array<ProspectCSV & { source?: string }> {
  return DEMO_PROSPECT_BULK_ROWS;
}

const LOCAL_DEMO_PROSPECT_ID_BASE = -10_000;

function prospectMergeKey(p: Pick<SavedProspect, "name" | "email" | "company">): string {
  return `${(p.email ?? "").toLowerCase()}|${p.name.toLowerCase()}|${(p.company ?? "").toLowerCase()}`;
}

/** Synthetic SavedProspect rows when the agents API is unavailable (negative ids). */
export function getLocalDemoSavedProspects(): SavedProspect[] {
  const now = new Date().toISOString();
  return getDemoProspectBulkRows().map((r, i) => ({
    id: LOCAL_DEMO_PROSPECT_ID_BASE - i,
    name: r.name,
    email: r.email,
    company: r.company,
    title: r.title,
    linkedin_url: r.linkedin_url,
    industry: r.industry,
    notes: r.notes,
    source: "demo_local",
    created_at: now,
  }));
}

export function isClientOnlyDemoProspectId(id: number): boolean {
  return id <= LOCAL_DEMO_PROSPECT_ID_BASE;
}

export function mergeLocalDemoProspects(prev: SavedProspect[]): { next: SavedProspect[]; added: number } {
  const local = getLocalDemoSavedProspects();
  const keys = new Set(prev.map(prospectMergeKey));
  const add = local.filter((p) => !keys.has(prospectMergeKey(p)));
  if (add.length === 0) return { next: prev, added: 0 };
  return { next: [...add, ...prev], added: add.length };
}

/**
 * In demo mode: fill any missing, invalid, or zero value with sample numbers.
 * Preserves real non-zero counts from the API (e.g. if you already have 12 leads, keep 12).
 */
export function mergeDashboardStats(
  real: Record<string, number> | null,
): Record<string, number> | null {
  if (!real) return null;
  const out: Record<string, number> = { ...real };
  for (const key of Object.keys(DEMO_DASHBOARD_STATS)) {
    const n = Number(out[key]);
    if (!Number.isFinite(n) || n === 0) {
      out[key] = DEMO_DASHBOARD_STATS[key];
    }
  }
  return out;
}

export function withDemoActivity(real: Record<string, unknown>[] | null): Record<string, unknown>[] {
  const list = real ?? [];
  if (list.length > 0) return list;
  return [...DEMO_ACTIVITY];
}
