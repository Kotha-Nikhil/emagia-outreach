"use client";

import { useState, useEffect } from "react";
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

const cssVars = {
  bgPrimary: "var(--bg-primary)",
  bgSecondary: "var(--bg-secondary)",
  bgTertiary: "var(--bg-tertiary)",
  bgElevated: "var(--bg-elevated)",
  borderSubtle: "var(--border-subtle)",
  borderDefault: "var(--border-default)",
  borderFocus: "var(--border-focus)",
  textPrimary: "var(--text-primary)",
  textSecondary: "var(--text-secondary)",
  textTertiary: "var(--text-tertiary)",
  accentPrimary: "var(--accent-primary)",
  accentSubtle: "var(--accent-subtle)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  info: "var(--info)",
  gradientAccent: "var(--gradient-accent)",
  fontMono: "var(--font-mono)",
};

function PlatformIcon({ platform }: { platform: string }) {
  const size = 20;
  const style: React.CSSProperties = {
    width: size,
    height: size,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 700,
    flexShrink: 0,
  };

  switch (platform) {
    case "twitter":
      return (
        <span style={{ ...style, background: "rgba(29,155,240,0.15)", color: "#1D9BF0" }}>X</span>
      );
    case "reddit":
      return (
        <span style={{ ...style, background: "rgba(255,69,0,0.15)", color: "#FF4500" }}>R</span>
      );
    case "forum":
    case "quora":
    case "forums":
      return (
        <span style={{ ...style, background: "rgba(99,102,241,0.15)", color: "#6366F1" }}>F</span>
      );
    default:
      return (
        <span style={{ ...style, background: "rgba(100,116,139,0.15)", color: "#94A3B8" }}>W</span>
      );
  }
}

function IntentBadge({ score, level }: { score: number; level: string }) {
  const pct = Math.round(score * 10);
  let bg: string, color: string, border: string;
  if (pct > 7 || level === "high") {
    bg = "rgba(16,185,129,0.12)";
    color = "#10B981";
    border = "rgba(16,185,129,0.3)";
  } else if (pct >= 4 || level === "medium") {
    bg = "rgba(245,158,11,0.12)";
    color = "#F59E0B";
    border = "rgba(245,158,11,0.3)";
  } else {
    bg = "rgba(100,116,139,0.12)";
    color = "#94A3B8";
    border = "rgba(100,116,139,0.3)";
  }
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "2px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        fontFamily: cssVars.fontMono,
        background: bg,
        color,
        border: `1px solid ${border}`,
      }}
    >
      {(score * 100).toFixed(0)}%
    </span>
  );
}

function SignalCard({
  lead,
  onGenerateOutreach,
}: {
  lead: SocialLead;
  onGenerateOutreach?: (lead: SocialLead) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      style={{
        background: cssVars.bgSecondary,
        border: `1px solid ${cssVars.borderDefault}`,
        borderRadius: 12,
        padding: 16,
        cursor: "pointer",
        transition: "border-color 0.15s, box-shadow 0.15s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--accent-primary)";
        e.currentTarget.style.boxShadow = "0 0 0 1px rgba(59,130,246,0.15)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--border-default)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <PlatformIcon platform={lead.platform} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {lead.title && (
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                style={{
                  color: cssVars.accentPrimary,
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: "none",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: "60%",
                }}
              >
                {lead.title}
              </a>
            )}
            <IntentBadge score={lead.intent_score} level={lead.intent_level} />
          </div>

          <p
            style={{
              color: cssVars.textSecondary,
              fontSize: 13,
              lineHeight: 1.5,
              marginTop: 6,
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: expanded ? 999 : 2,
              WebkitBoxOrient: "vertical",
            }}
          >
            {expanded ? lead.text : lead.text_excerpt || lead.text}
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginTop: 10,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: cssVars.textTertiary,
                textTransform: "capitalize",
              }}
            >
              {lead.platform}
            </span>

            {lead.author_company && (
              <span
                style={{
                  fontSize: 11,
                  color: cssVars.textSecondary,
                  background: cssVars.accentSubtle,
                  padding: "1px 8px",
                  borderRadius: 999,
                }}
              >
                {lead.author_company}
              </span>
            )}

            {lead.author_username && (
              <span style={{ fontSize: 11, color: cssVars.textTertiary }}>
                @{lead.author_username}
              </span>
            )}

            {lead.discovered_at && (
              <span style={{ fontSize: 11, color: cssVars.textTertiary, marginLeft: "auto" }}>
                {new Date(lead.discovered_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>

          {expanded && (
            <div style={{ marginTop: 12 }}>
              {lead.reason_for_relevance && (
                <div
                  style={{
                    background: cssVars.bgTertiary,
                    borderRadius: 8,
                    padding: "10px 14px",
                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: cssVars.textTertiary,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    AI Analysis
                  </span>
                  <p style={{ fontSize: 12, color: cssVars.textSecondary, marginTop: 4 }}>
                    {lead.reason_for_relevance}
                  </p>
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {lead.intent_keywords_matched?.map((kw) => (
                  <span
                    key={kw}
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: "rgba(245,158,11,0.1)",
                      color: "#F59E0B",
                      border: "1px solid rgba(245,158,11,0.2)",
                    }}
                  >
                    {kw}
                  </span>
                ))}
                {lead.product_keywords_matched?.map((kw) => (
                  <span
                    key={kw}
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: "rgba(59,130,246,0.1)",
                      color: "#3B82F6",
                      border: "1px solid rgba(59,130,246,0.2)",
                    }}
                  >
                    {kw}
                  </span>
                ))}
              </div>

              {lead.author_title && (
                <div style={{ fontSize: 12, color: cssVars.textTertiary, marginTop: 8 }}>
                  {lead.author_title}
                  {lead.author_followers != null &&
                    ` \u00B7 ${lead.author_followers.toLocaleString()} followers`}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onGenerateOutreach?.(lead);
                  }}
                  style={{
                    background: cssVars.gradientAccent,
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "6px 14px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Generate Outreach
                </button>
                <a
                  href={lead.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    background: cssVars.bgTertiary,
                    color: cssVars.textSecondary,
                    border: `1px solid ${cssVars.borderDefault}`,
                    borderRadius: 8,
                    padding: "6px 14px",
                    fontSize: 12,
                    fontWeight: 500,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  View Original
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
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
  const [searchProviderVal, setSearchProviderState] = useState<
    "dummy" | "serpapi" | "google_cse"
  >("dummy");
  const [error, setError] = useState<string | null>(null);
  const [intentFilter, setIntentFilter] = useState<number>(0);
  const [sinceDays, setSinceDays] = useState<number>(7);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25;
  const toast = useToast();
  const [sortBy, setSortBy] = useState<"intent_score" | "discovered_at">("intent_score");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [savedViews, setSavedViews] = useState<
    {
      name: string;
      minIntent: number;
      sinceDays: number;
      sortBy: string;
      sortOrder: "asc" | "desc";
      density: "comfortable" | "compact";
    }[]
  >(() => {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem("intent-views");
    return raw ? JSON.parse(raw) : [];
  });

  // Filter states for the feed filter bar
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [filterMinScore, setFilterMinScore] = useState<number>(0);

  useEffect(() => {
    loadConfig();
    loadStats();
    const savedDensity =
      typeof window !== "undefined" ? localStorage.getItem("intent-density") : null;
    if (savedDensity === "compact" || savedDensity === "comfortable") setDensity(savedDensity);
  }, []);

  const loadConfig = async () => {
    try {
      const cfg = await getLeadGenConfig();
      setConfig(cfg);
      if (cfg.search_provider) {
        setSearchProviderState(cfg.search_provider);
      }
      if (!keywords && cfg.product_keywords.length > 0) {
        setKeywords(cfg.product_keywords.slice(0, 4).join(", "));
      }
    } catch (e) {
      console.error("Failed to load config:", e);
    }
  };

  const loadStats = async () => {
    try {
      const s = await getLeadGenStats();
      setStats(s);
    } catch (e) {
      console.error("Failed to load stats:", e);
    }
  };

  const loadSavedLeads = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getSocialLeads({
        min_intent: intentFilter,
        since_days: sinceDays,
        limit: pageSize,
        offset: (nextPage - 1) * pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setSavedLeads(response.leads || []);
      setTotal(response.count || 0);
      setPage(nextPage);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const keywordList = keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
      const response = await searchSocialMedia({
        platforms,
        keywords: keywordList.length > 0 ? keywordList : undefined,
        max_results: 100,
      });
      setResults(response.leads || []);
      loadStats();
      toast({
        title: "Search complete",
        description: `${response.total_results} results`,
        variant: "success",
      });
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Search failed", description: e.message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const exportResults = (leads: SocialLead[]) => {
    const csv = [
      "Platform,URL,Author,Company,Title,Text,Intent Score,Intent Level,Keywords",
      ...leads.map(
        (l) =>
          `"${l.platform}","${l.url}","${l.author_username || ""}","${l.author_company || ""}","${l.title?.replace(/"/g, '""') || ""}","${l.text?.slice(0, 200).replace(/"/g, '""') || ""}",${l.intent_score},"${l.intent_level}","${l.product_keywords_matched?.join("; ") || ""}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `intent-signals-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    toast({ title: "Exported", description: `${leads.length} rows`, variant: "success" });
  };

  const togglePlatform = (platform: string) => {
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleProviderChange = async (provider: "dummy" | "serpapi" | "google_cse") => {
    try {
      setSearchProviderState(provider);
      await setSearchProvider(provider);
      toast({
        title: "Search provider updated",
        description:
          provider === "dummy"
            ? "Using mock search fallback"
            : `Now using ${provider === "serpapi" ? "SerpAPI" : "Google CSE"}`,
        variant: "success",
      });
    } catch (e: any) {
      toast({ title: "Failed to update provider", description: e.message, variant: "error" });
    }
  };

  const saveView = () => {
    const view = {
      name: `View ${savedViews.length + 1}`,
      minIntent: intentFilter,
      sinceDays,
      sortBy,
      sortOrder,
      density,
    };
    const next = [...savedViews, view];
    setSavedViews(next);
    localStorage.setItem("intent-views", JSON.stringify(next));
    toast({ title: "View saved", variant: "success" });
  };

  const applyView = (v: (typeof savedViews)[number]) => {
    setIntentFilter(v.minIntent);
    setSinceDays(v.sinceDays);
    setSortBy(v.sortBy as any);
    setSortOrder(v.sortOrder);
    setDensity(v.density);
    localStorage.setItem("intent-density", v.density);
    loadSavedLeads();
  };

  const handleGenerateOutreach = (lead: SocialLead) => {
    toast({
      title: "Generating outreach",
      description: `Creating personalized message for ${lead.author_company || lead.author_username || "lead"}...`,
      variant: "success",
    });
  };

  const filteredResults = results.filter((r) => {
    if (filterPlatform !== "all" && r.platform !== filterPlatform) return false;
    if (r.intent_score * 10 < filterMinScore) return false;
    return true;
  });

  const filteredSaved = savedLeads.filter((r) => {
    if (filterPlatform !== "all" && r.platform !== filterPlatform) return false;
    if (r.intent_score * 10 < filterMinScore) return false;
    return true;
  });

  const containerStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 24 };

  const panelStyle: React.CSSProperties = {
    background: cssVars.bgSecondary,
    border: `1px solid ${cssVars.borderDefault}`,
    borderRadius: 16,
    padding: 24,
  };

  const inputStyle: React.CSSProperties = {
    background: cssVars.bgTertiary,
    border: `1px solid ${cssVars.borderDefault}`,
    borderRadius: 8,
    padding: "10px 14px",
    color: cssVars.textPrimary,
    fontSize: 13,
    outline: "none",
    width: "100%",
  };

  const selectStyle: React.CSSProperties = {
    background: cssVars.bgTertiary,
    border: `1px solid ${cssVars.borderDefault}`,
    borderRadius: 8,
    padding: "8px 12px",
    color: cssVars.textPrimary,
    fontSize: 12,
    outline: "none",
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 500,
    color: cssVars.textTertiary,
    marginBottom: 6,
    display: "block",
  };

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 700,
              background: "linear-gradient(135deg, #3B82F6, #06B6D4)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              margin: 0,
            }}
          >
            Intent Signals
          </h1>
          <p style={{ color: cssVars.textTertiary, fontSize: 14, marginTop: 4 }}>
            Find prospects discussing relevant buying signals
          </p>
        </div>

        {stats && (
          <div style={{ display: "flex", gap: 12 }}>
            <StatChip label="Total Leads" value={stats.total_social_leads} color="#3B82F6" />
            <StatChip label="High Intent" value={stats.high_intent_leads} color="#10B981" />
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 2,
          background: cssVars.bgTertiary,
          borderRadius: 10,
          padding: 3,
          width: "fit-content",
        }}
      >
        {(
          [
            { key: "search", label: "Search" },
            { key: "saved", label: `Saved Leads${stats ? ` (${stats.total_social_leads})` : ""}` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key);
              if (tab.key === "saved") loadSavedLeads();
            }}
            style={{
              padding: "8px 20px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.15s",
              background: activeTab === tab.key ? cssVars.bgElevated : "transparent",
              color: activeTab === tab.key ? cssVars.textPrimary : cssVars.textTertiary,
              boxShadow:
                activeTab === tab.key ? "0 1px 3px rgba(0,0,0,0.3)" : "none",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar (shown for both tabs when there are results) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "12px 16px",
          background: cssVars.bgSecondary,
          border: `1px solid ${cssVars.borderDefault}`,
          borderRadius: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: cssVars.textTertiary }}>Platform</span>
          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            style={selectStyle}
          >
            <option value="all">All</option>
            <option value="twitter">Twitter</option>
            <option value="reddit">Reddit</option>
            <option value="forum">Forum</option>
            <option value="forums">Forums</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: cssVars.textTertiary }}>Min Score</span>
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={filterMinScore}
            onChange={(e) => setFilterMinScore(parseInt(e.target.value))}
            style={{ width: 100, accentColor: "#3B82F6" }}
          />
          <span
            style={{
              fontSize: 12,
              fontFamily: cssVars.fontMono,
              color: cssVars.accentPrimary,
              minWidth: 20,
            }}
          >
            {filterMinScore}
          </span>
        </div>

        {activeTab === "saved" && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: cssVars.textTertiary }}>Date Range</span>
              <select
                value={sinceDays}
                onChange={(e) => setSinceDays(parseInt(e.target.value))}
                style={selectStyle}
              >
                <option value={1}>24h</option>
                <option value={3}>3 days</option>
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: cssVars.textTertiary }}>Sort</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                style={selectStyle}
              >
                <option value="intent_score">Intent Score</option>
                <option value="discovered_at">Newest</option>
              </select>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                style={selectStyle}
              >
                <option value="desc">Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
              <Button variant="secondary" size="sm" onClick={() => loadSavedLeads(1)}>
                Apply
              </Button>
              <Button variant="secondary" size="sm" onClick={saveView}>
                Save View
              </Button>
              {savedLeads.length > 0 && (
                <Button variant="secondary" size="sm" onClick={() => exportResults(savedLeads)}>
                  Export
                </Button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Saved Views chips */}
      {activeTab === "saved" && savedViews.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {savedViews.map((v) => (
            <button
              key={v.name}
              onClick={() => applyView(v)}
              style={{
                background: cssVars.bgTertiary,
                border: `1px solid ${cssVars.borderDefault}`,
                borderRadius: 999,
                padding: "4px 14px",
                fontSize: 12,
                color: cssVars.textSecondary,
                cursor: "pointer",
              }}
            >
              {v.name}
            </button>
          ))}
        </div>
      )}

      {/* ========== SEARCH TAB ========== */}
      {activeTab === "search" && (
        <>
          <div style={panelStyle}>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Platform Selection */}
              <div>
                <label style={labelStyle}>Platforms to Search</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {["twitter", "reddit", "forums"].map((p) => (
                    <button
                      key={p}
                      onClick={() => togglePlatform(p)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 16px",
                        borderRadius: 10,
                        border: `1px solid ${platforms.includes(p) ? "rgba(59,130,246,0.5)" : cssVars.borderDefault}`,
                        background: platforms.includes(p) ? "rgba(59,130,246,0.1)" : cssVars.bgTertiary,
                        color: platforms.includes(p) ? cssVars.accentPrimary : cssVars.textTertiary,
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 500,
                        transition: "all 0.15s",
                      }}
                    >
                      <PlatformIcon platform={p} />
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Provider + Info row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Search Provider</label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {(
                      [
                        { key: "dummy", label: "Mock (no key)" },
                        { key: "serpapi", label: "SerpAPI" },
                        { key: "google_cse", label: "Google CSE" },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.key}
                        variant={searchProviderVal === opt.key ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => handleProviderChange(opt.key)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                  <p style={{ fontSize: 11, color: cssVars.textTertiary, marginTop: 8 }}>
                    {config?.search_provider === "serpapi" && config?.has_serpapi_key
                      ? "SerpAPI key detected."
                      : config?.search_provider === "google_cse" && config?.has_google_cse
                        ? "Google CSE key detected."
                        : "Using mock search until a provider with keys is selected."}
                  </p>
                </div>
                <div
                  style={{
                    background: cssVars.bgTertiary,
                    borderRadius: 10,
                    border: `1px solid ${cssVars.borderDefault}`,
                    padding: 14,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Badge variant="info">Audit & Validation</Badge>
                    <span style={{ fontSize: 11, color: cssVars.textTertiary }}>Live</span>
                  </div>
                  <ul
                    style={{
                      listStyle: "disc",
                      paddingLeft: 18,
                      marginTop: 8,
                      fontSize: 11,
                      color: cssVars.textTertiary,
                      lineHeight: 1.8,
                    }}
                  >
                    <li>Draft audit logging with PII masking</li>
                    <li>Deliverability stub runs when &quot;Validate before send&quot; is enabled</li>
                    <li>Metrics include latency and high-intent counts</li>
                  </ul>
                </div>
              </div>

              {/* Keywords */}
              <div>
                <label style={labelStyle}>Search Keywords (optional)</label>
                <input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="Leave empty to use default AR/O2C keywords..."
                  style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--border-focus)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border-default)")}
                />
                {config && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {config.product_keywords.slice(0, 6).map((kw) => (
                      <button
                        key={kw}
                        onClick={() => setKeywords((prev) => (prev ? `${prev}, ${kw}` : kw))}
                        style={{
                          padding: "3px 10px",
                          fontSize: 11,
                          borderRadius: 999,
                          background: cssVars.bgTertiary,
                          color: cssVars.textTertiary,
                          border: `1px solid ${cssVars.borderDefault}`,
                          cursor: "pointer",
                        }}
                      >
                        + {kw}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Search Button */}
              <Button
                onClick={handleSearch}
                disabled={loading || platforms.length === 0}
                variant="primary"
                size="lg"
                loading={loading}
                style={{ width: "100%" }}
              >
                {loading ? "Searching..." : `Search ${platforms.join(", ")}`}
              </Button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              style={{
                padding: 14,
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.2)",
                borderRadius: 10,
                color: "#EF4444",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {/* Search Results Feed */}
          {filteredResults.length > 0 && (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontWeight: 600, color: cssVars.textPrimary, fontSize: 15 }}>
                    {filteredResults.length} Results
                  </span>
                  <span style={{ fontSize: 13, color: "#10B981" }}>
                    {filteredResults.filter((r) => r.intent_level === "high").length} high intent
                  </span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => exportResults(results)}>
                  Export CSV
                </Button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {filteredResults.map((lead, i) => (
                  <SignalCard
                    key={lead.id || i}
                    lead={lead}
                    onGenerateOutreach={handleGenerateOutreach}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && results.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "64px 24px",
              }}
            >
              <svg
                width="64"
                height="64"
                viewBox="0 0 64 64"
                fill="none"
                style={{ margin: "0 auto 16px", opacity: 0.3 }}
              >
                <circle
                  cx="28"
                  cy="28"
                  r="20"
                  stroke="var(--text-tertiary)"
                  strokeWidth="2"
                />
                <line
                  x1="42"
                  y1="42"
                  x2="58"
                  y2="58"
                  stroke="var(--text-tertiary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: cssVars.textPrimary,
                  margin: 0,
                }}
              >
                Search Social Media for Intent Signals
              </h3>
              <p style={{ color: cssVars.textTertiary, fontSize: 13, marginTop: 8, maxWidth: 420, margin: "8px auto 0" }}>
                Select platforms and click search to find prospects discussing AR, collections, and
                finance automation
              </p>
            </div>
          )}
        </>
      )}

      {/* ========== SAVED TAB ========== */}
      {activeTab === "saved" && (
        <>
          {loading && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  style={{
                    background: cssVars.bgSecondary,
                    border: `1px solid ${cssVars.borderDefault}`,
                    borderRadius: 12,
                    padding: 16,
                    height: 88,
                    animation: "pulse 1.5s ease-in-out infinite",
                  }}
                />
              ))}
            </div>
          )}

          {!loading && filteredSaved.length > 0 && (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 13, color: cssVars.textTertiary }}>
                  {total} leads total | Page {page}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => loadSavedLeads(Math.max(1, page - 1))}
                    disabled={page === 1}
                    style={{
                      padding: "4px 12px",
                      borderRadius: 6,
                      border: `1px solid ${cssVars.borderDefault}`,
                      background: cssVars.bgTertiary,
                      color: cssVars.textSecondary,
                      fontSize: 12,
                      cursor: page === 1 ? "not-allowed" : "pointer",
                      opacity: page === 1 ? 0.4 : 1,
                    }}
                  >
                    Prev
                  </button>
                  <button
                    onClick={() =>
                      loadSavedLeads(page * pageSize < total ? page + 1 : page)
                    }
                    disabled={page * pageSize >= total}
                    style={{
                      padding: "4px 12px",
                      borderRadius: 6,
                      border: `1px solid ${cssVars.borderDefault}`,
                      background: cssVars.bgTertiary,
                      color: cssVars.textSecondary,
                      fontSize: 12,
                      cursor: page * pageSize >= total ? "not-allowed" : "pointer",
                      opacity: page * pageSize >= total ? 0.4 : 1,
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {filteredSaved.map((lead, i) => (
                  <SignalCard
                    key={lead.id || i}
                    lead={lead}
                    onGenerateOutreach={handleGenerateOutreach}
                  />
                ))}
              </div>
            </div>
          )}

          {!loading && savedLeads.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "64px 24px",
              }}
            >
              <svg
                width="64"
                height="64"
                viewBox="0 0 64 64"
                fill="none"
                style={{ margin: "0 auto 16px", opacity: 0.3 }}
              >
                <rect
                  x="8"
                  y="12"
                  width="48"
                  height="40"
                  rx="4"
                  stroke="var(--text-tertiary)"
                  strokeWidth="2"
                />
                <path d="M8 24h48" stroke="var(--text-tertiary)" strokeWidth="2" />
                <circle cx="32" cy="36" r="6" stroke="var(--accent-primary)" strokeWidth="2" />
              </svg>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: cssVars.textPrimary,
                  margin: 0,
                }}
              >
                No Saved Leads
              </h3>
              <p style={{ color: cssVars.textTertiary, fontSize: 13, marginTop: 8 }}>
                Search social media to discover and save leads
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      style={{
        padding: "8px 16px",
        borderRadius: 12,
        background: `${color}10`,
        border: `1px solid ${color}30`,
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          color,
          fontFamily: "var(--font-mono)",
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>{label}</div>
    </div>
  );
}
