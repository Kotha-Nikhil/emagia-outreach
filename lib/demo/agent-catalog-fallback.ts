import type { Product, Template } from "@/lib/api/agents";

/**
 * Shown when demo mode is on and agents/products or templates API returns nothing
 * (usually because the Python backend is not running).
 */
export const DEMO_AGENT_PRODUCTS_FALLBACK: Product[] = [
  {
    key: "receivables_management",
    name: "AI-powered Receivables Management",
    short_name: "Receivables",
    description: "Demo catalog — run the agents API for your real product list.",
  },
  {
    key: "gia_alphacash",
    name: "Gia AlphaCash",
    short_name: "AlphaCash",
    description: "Demo catalog.",
  },
  {
    key: "gia_collect",
    name: "Gia Collect",
    short_name: "Collect",
    description: "Demo catalog.",
  },
  {
    key: "cash_application",
    name: "AI-powered Cash Application",
    short_name: "Cash App",
    description: "Demo catalog.",
  },
];

export const DEMO_AGENT_EMAIL_TEMPLATES_FALLBACK: Template[] = [
  { key: "custom", name: "AI-Generated Custom" },
  { key: "ar_visibility", name: "AR Visibility" },
  { key: "cash_recovery", name: "Cash Recovery with AI" },
  { key: "collections_automation", name: "AI Collections at Scale" },
  { key: "dso_reduction", name: "DSO Reduction" },
];

export const DEMO_AGENT_LINKEDIN_TEMPLATES_FALLBACK: Template[] = [
  { key: "custom", name: "AI-Generated Custom" },
  { key: "connection_request", name: "Connection Request" },
  { key: "ar_pain_point", name: "AR Pain Point" },
  { key: "cash_recovery_li", name: "Cash Recovery" },
  { key: "follow_up", name: "Follow-Up" },
];

/** Keep Select value in sync with loaded rows (fixes legacy defaults vs DB ids). */
export function coerceAgentProductKey(current: string, products: Product[]): string {
  if (products.length === 0) return current;
  if (products.some((p) => p.key === current)) return current;
  if (current === "receivables_management") {
    const receivables = products.find((p) => p.key === "receivables");
    if (receivables) return receivables.key;
  }
  return products[0]!.key;
}

export function coerceAgentEmailTemplateKey(current: string, templates: Template[]): string {
  if (templates.length === 0) return current;
  if (templates.some((t) => t.key === current)) return current;
  if (current === "custom") {
    const seeded = templates.find((t) => t.key === "custom_email");
    if (seeded) return seeded.key;
  }
  return templates[0]!.key;
}

export function coerceAgentLinkedInTemplateKey(current: string, templates: Template[]): string {
  if (templates.length === 0) return current;
  if (templates.some((t) => t.key === current)) return current;
  if (current === "custom") {
    const seeded = templates.find((t) => t.key === "custom_linkedin");
    if (seeded) return seeded.key;
  }
  return templates[0]!.key;
}
