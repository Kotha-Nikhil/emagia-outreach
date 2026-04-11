"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { DemoWorkspaceHint } from "@/components/demo/DemoWorkspaceHint";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import {
  DEMO_SOCIAL_SAMPLE_COUNT,
  demoLeadGenStatsFallback,
  EMPTY_LEAD_GEN_STATS,
  getDemoSocialLeads,
} from "@/lib/demo/workspace-samples";
import {
  searchSocialMedia,
  getSocialLeads,
  getLeadGenStats,
  getLeadGenConfig,
  setSearchProvider,
  type SocialLead,
  type LeadGenStats,
  type LeadGenConfig,
} from "@/lib/api/agents";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toaster";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import clsx from "clsx";
import {
  Target, ExternalLink, Download, Save, Bird, MessageCircle, Globe, Plus,
} from "lucide-react";

function PlatformIcon({ platform }: { platform: string }) {
  const base = "w-6 h-6 flex items-center justify-center rounded-md text-[11px] font-bold shrink-0";
  switch (platform) {
    case "twitter":
      return <span className={clsx(base, "bg-[#E8F5FE] text-[#1D9BF0]")}><Bird size={12} /></span>;
    case "reddit":
      return <span className={clsx(base, "bg-[#FEF0EF] text-[#FF4500]")}>R</span>;
    case "forum": case "quora": case "forums":
      return <span className={clsx(base, "bg-[var(--card-purple-light)] text-[var(--card-purple)]")}><MessageCircle size={12} /></span>;
    default:
      return <span className={clsx(base, "bg-[var(--bg-input)] text-[var(--text-tertiary)]")}><Globe size={12} /></span>;
  }
}

function IntentBadge({ score, level }: { score: number; level: string }) {
  const pct = Math.round(score * 10);
  let variant: "success" | "warning" | "default" = "default";
  if (pct > 7 || level === "high") variant = "success";
  else if (pct >= 4 || level === "medium") variant = "warning";
  return <Badge variant={variant} className="font-mono">{(score * 100).toFixed(0)}%</Badge>;
}

function SignalCard({ lead, onGenerateOutreach }: { lead: SocialLead; onGenerateOutreach?: (lead: SocialLead) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card
      className="!p-4 cursor-pointer"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <PlatformIcon platform={lead.platform} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {lead.title && (
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-[var(--accent-primary)] font-semibold text-sm hover:underline truncate max-w-[60%]"
              >
                {lead.title}
              </a>
            )}
            <IntentBadge score={lead.intent_score} level={lead.intent_level} />
          </div>

          <p className={clsx("text-[13px] text-[var(--text-secondary)] leading-relaxed mt-1.5", !expanded && "line-clamp-2")}>
            {expanded ? lead.text : lead.text_excerpt || lead.text}
          </p>

          <div className="flex items-center gap-3 mt-2.5 flex-wrap text-[11px] text-[var(--text-tertiary)]">
            <span className="capitalize">{lead.platform}</span>
            {lead.author_company && (
              <span className="bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] px-2 py-0.5 rounded-full text-[11px]">
                {lead.author_company}
              </span>
            )}
            {lead.author_username && <span>@{lead.author_username}</span>}
            {lead.discovered_at && (
              <span className="ml-auto">
                {new Date(lead.discovered_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </span>
            )}
          </div>

          {expanded && (
            <div className="mt-3">
              {lead.reason_for_relevance && (
                <div className="bg-[var(--bg-input)] rounded-[var(--radius-sm)] px-3.5 py-2.5 mb-2.5">
                  <span className="text-[10px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wide">AI Analysis</span>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{lead.reason_for_relevance}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {lead.intent_keywords_matched?.map((kw) => (
                  <Badge key={kw} variant="warning">{kw}</Badge>
                ))}
                {lead.product_keywords_matched?.map((kw) => (
                  <Badge key={kw} variant="default">{kw}</Badge>
                ))}
              </div>
              {lead.author_title && (
                <div className="text-xs text-[var(--text-tertiary)] mt-2">
                  {lead.author_title}
                  {lead.author_followers != null && ` · ${lead.author_followers.toLocaleString()} followers`}
                </div>
              )}
              <div className="flex gap-2 mt-3">
                <Button onClick={(e) => { e.stopPropagation(); onGenerateOutreach?.(lead); }} variant="primary" size="sm">Generate Outreach</Button>
                <a href={lead.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                  <Button variant="secondary" size="sm"><ExternalLink size={14} /> View Original</Button>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function StatChip({ label, value, bg, color }: { label: string; value: number; bg: string; color: string }) {
  return (
    <div className="px-4 py-2 rounded-[var(--radius-md)] text-center" style={{ background: bg }}>
      <div className="text-xl font-bold font-mono" style={{ color }}>{value}</div>
      <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
    </div>
  );
}

export default function IntentSignalsAgent() {
  const [activeTab, setActiveTab] = useState<"search" | "saved">("search");
  const [platforms, setPlatforms] = useState<string[]>(["twitter", "reddit"]);
  const [keywords, setKeywords] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SocialLead[]>([]);
  const [savedLeads, setSavedLeads] = useState<SocialLead[]>([]);
  const [stats, setStats] = useState<LeadGenStats | null>(null);
  const [config, setConfig] = useState<LeadGenConfig | null>(null);
  const [searchProviderVal, setSearchProviderState] = useState<"dummy" | "serpapi" | "google_cse">("dummy");
  const [intentFilter, setIntentFilter] = useState<number>(0);
  const [sinceDays, setSinceDays] = useState<number>(7);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25;
  const toast = useToast();
  const [sortBy, setSortBy] = useState<"intent_score" | "discovered_at">("intent_score");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [savedViews, setSavedViews] = useState<{ name: string; minIntent: number; sinceDays: number; sortBy: string; sortOrder: "asc" | "desc" }[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem("intent-views");
    return raw ? JSON.parse(raw) : [];
  });
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [filterMinScore, setFilterMinScore] = useState<number>(0);

  const keywordsRef = useRef(keywords);
  keywordsRef.current = keywords;

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await getLeadGenConfig();
      setConfig(cfg);
      if (cfg.search_provider) setSearchProviderState(cfg.search_provider);
      if (!keywordsRef.current && cfg.product_keywords.length > 0) {
        setKeywords(cfg.product_keywords.slice(0, 4).join(", "));
      }
    } catch {
      /* agents API down — avoid console.error (Next dev overlay) */
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      setStats(await getLeadGenStats());
    } catch {
      setStats(isAppDemoEnabled() ? EMPTY_LEAD_GEN_STATS : null);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
    void loadStats();
  }, [loadConfig, loadStats]);

  const displayStats = useMemo(
    () => (stats && isAppDemoEnabled() ? demoLeadGenStatsFallback(stats) : stats),
    [stats],
  );

  const loadSavedLeads = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getSocialLeads({ min_intent: intentFilter, since_days: sinceDays, limit: pageSize, offset: (nextPage - 1) * pageSize, sort_by: sortBy, sort_order: sortOrder });
      setSavedLeads(response.leads || []);
      setTotal(response.count || 0);
      setPage(nextPage);
    } catch (e: unknown) {
      toast({ title: "Load failed", description: e instanceof Error ? e.message : "Error", variant: "error" });
    } finally { setLoading(false); }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const keywordList = keywords.split(",").map(k => k.trim()).filter(Boolean);
      const response = await searchSocialMedia({ platforms, keywords: keywordList.length > 0 ? keywordList : undefined, max_results: 100 });
      setResults(response.leads || []);
      loadStats();
      toast({ title: "Search complete", description: `${response.total_results} results`, variant: "success" });
    } catch (e: unknown) {
      toast({ title: "Search failed", description: e instanceof Error ? e.message : "Error", variant: "error" });
    } finally { setLoading(false); }
  };

  const exportResults = (leads: SocialLead[]) => {
    const csv = ["Platform,URL,Author,Company,Title,Text,Intent Score,Intent Level,Keywords",
      ...leads.map(l => `"${l.platform}","${l.url}","${l.author_username || ""}","${l.author_company || ""}","${l.title?.replace(/"/g, '""') || ""}","${l.text?.slice(0, 200).replace(/"/g, '""') || ""}",${l.intent_score},"${l.intent_level}","${l.product_keywords_matched?.join("; ") || ""}"`)
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `intent-signals-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    toast({ title: "Exported", description: `${leads.length} rows`, variant: "success" });
  };

  const togglePlatform = (platform: string) => setPlatforms(prev => prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform]);

  const handleProviderChange = async (provider: "dummy" | "serpapi" | "google_cse") => {
    try {
      setSearchProviderState(provider);
      await setSearchProvider(provider);
      toast({ title: "Provider updated", description: provider === "dummy" ? "Mock fallback" : provider === "serpapi" ? "SerpAPI" : "Google CSE", variant: "success" });
    } catch (e: unknown) {
      toast({ title: "Failed", description: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const saveView = () => {
    const view = { name: `View ${savedViews.length + 1}`, minIntent: intentFilter, sinceDays, sortBy, sortOrder };
    const next = [...savedViews, view];
    setSavedViews(next);
    localStorage.setItem("intent-views", JSON.stringify(next));
    toast({ title: "View saved", variant: "success" });
  };

  const applyView = (v: (typeof savedViews)[number]) => {
    setIntentFilter(v.minIntent);
    setSinceDays(v.sinceDays);
    setSortBy(v.sortBy as "intent_score" | "discovered_at");
    setSortOrder(v.sortOrder);
    loadSavedLeads();
  };

  const handleGenerateOutreach = (lead: SocialLead) => {
    toast({ title: "Generating outreach", description: `For ${lead.author_company || lead.author_username || "lead"}...`, variant: "success" });
  };

  const filteredResults = results.filter(r => {
    if (filterPlatform !== "all" && r.platform !== filterPlatform) return false;
    if (r.intent_score * 10 < filterMinScore) return false;
    return true;
  });

  const filteredSaved = savedLeads.filter(r => {
    if (filterPlatform !== "all" && r.platform !== filterPlatform) return false;
    if (r.intent_score * 10 < filterMinScore) return false;
    return true;
  });

  return (
    <div className="page-enter flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex flex-col gap-2 min-w-0 max-w-xl">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Intent Signals</h1>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">Find prospects discussing relevant buying signals</p>
          </div>
          <DemoWorkspaceHint />
        </div>
        {displayStats && (
          <div className="flex gap-3">
            <StatChip label="Total Leads" value={displayStats.total_social_leads} bg="var(--card-blue-light)" color="var(--card-blue)" />
            <StatChip label="High Intent" value={displayStats.high_intent_leads} bg="var(--success-light)" color="var(--success)" />
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { value: "search", label: "Search" },
          { value: "saved", label: `Saved Leads${displayStats ? ` (${displayStats.total_social_leads})` : ""}` },
        ]}
        value={activeTab}
        onChange={(v) => { setActiveTab(v as "search" | "saved"); if (v === "saved") loadSavedLeads(); }}
        variant="pill"
      />

      {/* Filter Bar */}
      <Card hover={false} className="!p-3 flex items-center gap-4 flex-wrap">
        <Select
          options={[{ value: "all", label: "All Platforms" }, { value: "twitter", label: "Twitter" }, { value: "reddit", label: "Reddit" }, { value: "forum", label: "Forum" }]}
          value={filterPlatform}
          onChange={setFilterPlatform}
          className="w-36"
        />
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-tertiary)]">Min Score</span>
          <input type="range" min={0} max={10} step={1} value={filterMinScore} onChange={e => setFilterMinScore(parseInt(e.target.value))} className="w-24 accent-[var(--accent-primary)]" />
          <span className="text-xs font-mono text-[var(--accent-primary)] w-5">{filterMinScore}</span>
        </div>

        {activeTab === "saved" && (
          <>
            <Select options={[{ value: "1", label: "24h" }, { value: "3", label: "3 days" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} value={String(sinceDays)} onChange={v => setSinceDays(parseInt(v))} className="w-28" />
            <Select options={[{ value: "intent_score", label: "Intent Score" }, { value: "discovered_at", label: "Newest" }]} value={sortBy} onChange={v => setSortBy(v as "intent_score" | "discovered_at")} className="w-32" />
            <Select options={[{ value: "desc", label: "Desc" }, { value: "asc", label: "Asc" }]} value={sortOrder} onChange={v => setSortOrder(v as "asc" | "desc")} className="w-24" />
            <div className="flex gap-2 ml-auto">
              <Button variant="secondary" size="sm" onClick={() => loadSavedLeads(1)}>Apply</Button>
              <Button variant="ghost" size="sm" onClick={saveView}><Save size={14} /> Save View</Button>
              {savedLeads.length > 0 && <Button variant="ghost" size="sm" onClick={() => exportResults(savedLeads)}><Download size={14} /> Export</Button>}
            </div>
          </>
        )}
      </Card>

      {activeTab === "saved" && savedViews.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {savedViews.map(v => (
            <button key={v.name} onClick={() => applyView(v)} className="bg-[var(--bg-input)] border border-[var(--border-light)] rounded-full px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors">
              {v.name}
            </button>
          ))}
        </div>
      )}

      {/* SEARCH TAB */}
      {activeTab === "search" && (
        <>
          <Card hover={false}>
            <div className="flex flex-col gap-5">
              <div>
                <label className="text-xs font-medium text-[var(--text-primary)] block mb-2">Platforms to Search</label>
                <div className="flex gap-2 flex-wrap">
                  {["twitter", "reddit", "forums"].map(p => (
                    <button
                      key={p}
                      onClick={() => togglePlatform(p)}
                      className={clsx(
                        "flex items-center gap-2 px-4 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-all cursor-pointer border",
                        platforms.includes(p)
                          ? "bg-[var(--accent-primary-light)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                          : "bg-[var(--bg-input)] border-[var(--border-light)] text-[var(--text-tertiary)] hover:border-[var(--text-tertiary)]",
                      )}
                    >
                      <PlatformIcon platform={p} />
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[var(--text-primary)] block mb-2">Search Provider</label>
                  <div className="flex gap-2 flex-wrap">
                    {([{ key: "dummy", label: "Mock" }, { key: "serpapi", label: "SerpAPI" }, { key: "google_cse", label: "Google CSE" }] as const).map(opt => (
                      <Button key={opt.key} variant={searchProviderVal === opt.key ? "primary" : "secondary"} size="sm" onClick={() => handleProviderChange(opt.key)}>{opt.label}</Button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--text-tertiary)] mt-2">
                    {config?.search_provider === "serpapi" && config?.has_serpapi_key ? "SerpAPI key detected." : config?.search_provider === "google_cse" && config?.has_google_cse ? "Google CSE key detected." : "Using mock search."}
                  </p>
                </div>
                <Card hover={false} className="!bg-[var(--bg-input)] !shadow-none">
                  <div className="flex items-center gap-2">
                    <Badge variant="info">Audit & Validation</Badge>
                    <span className="text-[11px] text-[var(--text-tertiary)]">Live</span>
                  </div>
                  <ul className="list-disc pl-4 mt-2 text-[11px] text-[var(--text-tertiary)] leading-relaxed space-y-0.5">
                    <li>Draft audit logging with PII masking</li>
                    <li>Deliverability stub when validate enabled</li>
                    <li>Metrics include latency and intent counts</li>
                  </ul>
                </Card>
              </div>

              <div>
                <Input
                  label="Search Keywords (optional)"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="Leave empty to use default keywords..."
                />
                {config && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {config.product_keywords.slice(0, 6).map(kw => (
                      <button key={kw} onClick={() => setKeywords(prev => prev ? `${prev}, ${kw}` : kw)} className="flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-full bg-[var(--bg-input)] text-[var(--text-tertiary)] border border-[var(--border-light)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer transition-colors">
                        <Plus size={10} /> {kw}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isAppDemoEnabled() && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full h-10 text-[13px]"
                  onClick={() => {
                    const leads = getDemoSocialLeads();
                    setResults(leads);
                    toast({
                      title: "Sample signals loaded",
                      description: `${leads.length} demo posts — use Search for live mock/API results.`,
                      variant: "info",
                    });
                  }}
                >
                  Load {DEMO_SOCIAL_SAMPLE_COUNT} sample signals
                </Button>
              )}
              <Button onClick={handleSearch} disabled={loading || platforms.length === 0} variant="primary" className="w-full h-12" loading={loading}>
                {loading ? "Searching..." : `Search ${platforms.join(", ")}`}
              </Button>
            </div>
          </Card>

          {filteredResults.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-[var(--text-primary)] text-[15px]">{filteredResults.length} Results</span>
                  <span className="text-[13px] text-[var(--success)]">{filteredResults.filter(r => r.intent_level === "high").length} high intent</span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => exportResults(results)}><Download size={14} /> Export CSV</Button>
              </div>
              <div className="flex flex-col gap-2">
                {filteredResults.map((lead, i) => <SignalCard key={lead.id || i} lead={lead} onGenerateOutreach={handleGenerateOutreach} />)}
              </div>
            </div>
          )}

          {!loading && results.length === 0 && (
            <EmptyState icon={Target} title="Search Social Media for Intent Signals" description="Select platforms and click search to find prospects discussing AR, collections, and finance automation" />
          )}
        </>
      )}

      {/* SAVED TAB */}
      {activeTab === "saved" && (
        <>
          {loading && (
            <div className="flex flex-col gap-2">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} height={88} className="rounded-[var(--radius-lg)]" />)}
            </div>
          )}
          {!loading && filteredSaved.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-[13px] text-[var(--text-tertiary)]">{total} leads total | Page {page}</span>
                <div className="flex gap-2">
                  <Button onClick={() => loadSavedLeads(Math.max(1, page - 1))} disabled={page === 1} variant="secondary" size="sm">Prev</Button>
                  <Button onClick={() => loadSavedLeads(page * pageSize < total ? page + 1 : page)} disabled={page * pageSize >= total} variant="secondary" size="sm">Next</Button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {filteredSaved.map((lead, i) => <SignalCard key={lead.id || i} lead={lead} onGenerateOutreach={handleGenerateOutreach} />)}
              </div>
            </div>
          )}
          {!loading && savedLeads.length === 0 && (
            <EmptyState icon={Save} title="No Saved Leads" description="Search social media to discover and save leads" />
          )}
        </>
      )}
    </div>
  );
}
