"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  discoverCompanies,
  discoverContacts,
  generateEmailCandidates,
  getDiscoveredCompanies,
  getDiscoveredContacts,
  getLeadGenStats,
  type DiscoveredCompany,
  type DiscoveredContact,
  type EmailCandidate,
  type LeadGenStats,
} from "@/lib/api/agents";
import { useToast } from "@/components/ui/Toaster";

/* ─── shared inline-style helpers ─── */

const s = {
  page: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 24,
    fontFamily: "var(--font-display)",
  },
  panel: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-subtle)",
    borderRadius: 12,
    overflow: "hidden" as const,
  },
  panelInner: {
    padding: 24,
  },
  input: {
    width: "100%",
    background: "var(--bg-tertiary)",
    border: "1px solid var(--border-default)",
    borderRadius: 8,
    padding: "10px 14px",
    color: "var(--text-primary)",
    fontSize: 14,
    fontFamily: "var(--font-display)",
    outline: "none",
    transition: "border-color .15s",
  },
  textarea: {
    width: "100%",
    background: "var(--bg-tertiary)",
    border: "1px solid var(--border-default)",
    borderRadius: 8,
    padding: "10px 14px",
    color: "var(--text-primary)",
    fontSize: 14,
    fontFamily: "var(--font-display)",
    outline: "none",
    resize: "vertical" as const,
    transition: "border-color .15s",
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 500,
    color: "var(--text-secondary)",
    marginBottom: 6,
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
  },
  btnPrimary: {
    background: "var(--gradient-accent)",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "10px 20px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    transition: "opacity .15s, transform .1s",
    fontFamily: "var(--font-display)",
  },
  btnSecondary: {
    background: "var(--bg-tertiary)",
    color: "var(--text-secondary)",
    border: "1px solid var(--border-default)",
    borderRadius: 8,
    padding: "8px 16px",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    transition: "background .15s, color .15s",
    fontFamily: "var(--font-display)",
  },
  btnGhost: {
    background: "transparent",
    color: "var(--text-tertiary)",
    border: "1px solid transparent",
    borderRadius: 8,
    padding: "8px 16px",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    transition: "background .15s, color .15s",
    fontFamily: "var(--font-display)",
  },
  chip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 500,
    border: "1px solid var(--border-default)",
    background: "var(--bg-tertiary)",
    color: "var(--text-secondary)",
  },
  badge: (color: string) => ({
    display: "inline-block",
    padding: "2px 8px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 600,
    background: `${color}18`,
    color,
    letterSpacing: "0.02em",
  }),
  skeleton: {
    borderRadius: 6,
    background:
      "linear-gradient(90deg, var(--bg-tertiary) 25%, var(--bg-elevated) 50%, var(--bg-tertiary) 75%)",
    backgroundSize: "200% 100%",
    animation: "shimmer 1.5s ease-in-out infinite",
  },
  emptyState: {
    textAlign: "center" as const,
    padding: "64px 24px",
    color: "var(--text-tertiary)",
  },
};

/* ─── small reusable pieces ─── */

function SkeletonBlock({ width = "100%", height = 16 }: { width?: string | number; height?: number }) {
  return <div style={{ ...s.skeleton, width, height }} />;
}

function SkeletonRow() {
  return (
    <div style={{ display: "flex", gap: 16, padding: "14px 16px", borderBottom: "1px solid var(--border-subtle)" }}>
      <SkeletonBlock width="25%" height={14} />
      <SkeletonBlock width="18%" height={14} />
      <SkeletonBlock width="12%" height={14} />
      <SkeletonBlock width="20%" height={14} />
      <SkeletonBlock width="10%" height={14} />
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ ...s.panel, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
      <SkeletonBlock width="60%" height={18} />
      <SkeletonBlock width="40%" height={12} />
      <SkeletonBlock width="80%" height={12} />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <SkeletonBlock width={80} height={30} />
        <SkeletonBlock width={60} height={30} />
      </div>
    </div>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) {
  return (
    <div style={s.emptyState}>
      <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.4 }}>{icon}</div>
      <h3 style={{ fontSize: 18, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 6 }}>{title}</h3>
      <p style={{ fontSize: 14, color: "var(--text-tertiary)", maxWidth: 360, margin: "0 auto" }}>{subtitle}</p>
    </div>
  );
}

function CompletenessIndicator({ contact }: { contact: DiscoveredContact }) {
  const fields = [contact.full_name, contact.title, contact.email, contact.linkedin_url, contact.seniority_level];
  const filled = fields.filter(Boolean).length;
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <div
          key={n}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: n <= filled ? "var(--success)" : "var(--bg-elevated)",
            transition: "background .2s",
          }}
        />
      ))}
      <span style={{ fontSize: 11, color: "var(--text-tertiary)", marginLeft: 4 }}>{filled}/5</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function LeadDiscoveryAgent() {
  const [activeTab, setActiveTab] = useState<"companies" | "contacts" | "email">("companies");
  const [stats, setStats] = useState<LeadGenStats | null>(null);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const toast = useToast();

  useEffect(() => {
    loadStats();
    const savedDensity = typeof window !== "undefined" ? localStorage.getItem("lead-density") : null;
    if (savedDensity === "compact" || savedDensity === "comfortable") setDensity(savedDensity);
  }, []);

  const loadStats = async () => {
    try {
      const data = await getLeadGenStats();
      setStats(data);
    } catch (e) {
      console.error("Failed to load stats:", e);
    }
  };

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "companies", label: "Companies" },
    { key: "contacts", label: "Contacts" },
    { key: "email", label: "Email Finder" },
  ];

  return (
    <div style={s.page}>
      {/* ── header row ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "var(--text-primary)",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Lead Discovery
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--text-tertiary)" }}>
            Find companies and finance decision-makers
          </p>
        </div>

        {stats && (
          <div style={{ display: "flex", gap: 10 }}>
            {[
              { value: stats.total_companies, label: "Companies", color: "var(--accent-primary)" },
              { value: stats.total_contacts, label: "Contacts", color: "var(--info)" },
              { value: stats.contacts_with_email, label: "With Email", color: "var(--success)" },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 10,
                  padding: "10px 18px",
                  minWidth: 90,
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 22, fontWeight: 700, color: item.color, fontFamily: "var(--font-mono)" }}>
                  {item.value}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 2, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── tab bar ── */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border-subtle)", paddingBottom: 0 }}>
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                background: active ? "var(--bg-secondary)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-tertiary)",
                border: active ? "1px solid var(--border-subtle)" : "1px solid transparent",
                borderBottom: active ? "1px solid var(--bg-secondary)" : "1px solid transparent",
                borderRadius: "8px 8px 0 0",
                padding: "10px 20px",
                fontSize: 14,
                fontWeight: active ? 600 : 500,
                cursor: "pointer",
                fontFamily: "var(--font-display)",
                transition: "color .15s, background .15s",
                position: "relative",
                bottom: -1,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── tab content ── */}
      {activeTab === "companies" && <CompaniesTab onRefresh={loadStats} density={density} setDensity={setDensity} toast={toast} />}
      {activeTab === "contacts" && <ContactsTab onRefresh={loadStats} density={density} setDensity={setDensity} toast={toast} />}
      {activeTab === "email" && <EmailFinderTab />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   COMPANIES TAB
   ═══════════════════════════════════════════════════════════════ */

function CompaniesTab({
  onRefresh,
  density,
  setDensity,
  toast,
}: {
  onRefresh: () => void;
  density: "comfortable" | "compact";
  setDensity: (d: "comfortable" | "compact") => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [companyNames, setCompanyNames] = useState("");
  const [discoverWebsites, setDiscoverWebsites] = useState(true);
  const [enrich, setEnrich] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveredCompany[]>([]);
  const [savedCompanies, setSavedCompanies] = useState<DiscoveredCompany[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [industryFilter, setIndustryFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [targetOnly, setTargetOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [sortField, setSortField] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const pageSize = 20;

  const [savedViews, setSavedViews] = useState<{ name: string; industry?: string; targetOnly?: boolean }[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem("company-views");
    return raw ? JSON.parse(raw) : [];
  });

  const loadSavedCompanies = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getDiscoveredCompanies({
        limit: pageSize,
        offset: (nextPage - 1) * pageSize,
        industry: industryFilter || undefined,
        is_target: targetOnly ? true : undefined,
      });
      setSavedCompanies(response.companies || []);
      setTotal(response.count || 0);
      setPage(nextPage);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDiscover = async () => {
    setLoading(true);
    setError(null);
    try {
      const names = companyNames
        .split("\n")
        .map((n) => n.trim())
        .filter(Boolean);
      if (names.length === 0) {
        setError("Please enter at least one company name");
        return;
      }
      const response = await discoverCompanies({
        company_names: names,
        discover_websites: discoverWebsites,
        enrich,
      });
      setResults(response.companies || []);
      onRefresh();
      toast({ title: "Discovery complete", description: `${response.companies?.length || 0} companies`, variant: "success" });
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Discovery failed", description: e.message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const exportCompanies = (companies: DiscoveredCompany[]) => {
    const csv = [
      "Name,Domain,Industry,Employees,Revenue,Location,LinkedIn,Target Score",
      ...companies.map(
        (c) =>
          `"${c.name}","${c.domain || ""}","${c.industry || ""}","${c.employee_range || c.employee_count || ""}","${c.revenue_range || c.revenue_usd || ""}","${[c.headquarters_city, c.headquarters_state, c.headquarters_country].filter(Boolean).join(", ")}","${c.linkedin_url || ""}",${c.target_score?.toFixed(2) || 0}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `companies-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    toast({ title: "Exported", description: `${companies.length} rows`, variant: "success" });
  };

  const saveView = () => {
    const view = { name: `View ${savedViews.length + 1}`, industry: industryFilter || undefined, targetOnly };
    const next = [...savedViews, view];
    setSavedViews(next);
    localStorage.setItem("company-views", JSON.stringify(next));
    toast({ title: "View saved", variant: "success" });
  };

  const applyView = (v: { name: string; industry?: string; targetOnly?: boolean }) => {
    setIndustryFilter(v.industry || "");
    setTargetOnly(!!v.targetOnly);
    loadSavedCompanies();
  };

  const sorted = useMemo(() => {
    const list = showSaved ? savedCompanies : results;
    if (!sortField) return list;
    return [...list].sort((a: any, b: any) => {
      const av = a[sortField] ?? "";
      const bv = b[sortField] ?? "";
      if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av;
      return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }, [showSaved, savedCompanies, results, sortField, sortDir]);

  const toggleSort = (field: string) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const displayCompanies = sorted;
  const totalCount = showSaved ? total : results.length;
  const targetMatchCount = displayCompanies.filter((c) => c.is_target_profile).length;

  const employeeFilteredCompanies = useMemo(() => {
    if (!employeeFilter) return displayCompanies;
    const [minStr, maxStr] = employeeFilter.split("-");
    const min = parseInt(minStr) || 0;
    const max = parseInt(maxStr) || Infinity;
    return displayCompanies.filter((c) => {
      const count = c.employee_count || 0;
      return count >= min && count <= max;
    });
  }, [displayCompanies, employeeFilter]);

  const finalCompanies = employeeFilter ? employeeFilteredCompanies : displayCompanies;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ── mode toggle ── */}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={() => setShowSaved(false)}
          style={!showSaved ? { ...s.btnPrimary, padding: "8px 16px", fontSize: 13 } : { ...s.btnSecondary }}
        >
          Discover New
        </button>
        <button
          onClick={() => {
            setShowSaved(true);
            loadSavedCompanies();
          }}
          style={showSaved ? { ...s.btnPrimary, padding: "8px 16px", fontSize: 13 } : { ...s.btnSecondary }}
        >
          Saved Companies
        </button>
      </div>

      {/* ── discover form ── */}
      {!showSaved && (
        <>
          <div style={{ ...s.panel }}>
            <div style={s.panelInner}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={s.label}>Company Names (one per line)</label>
                  <textarea
                    value={companyNames}
                    onChange={(e) => setCompanyNames(e.target.value)}
                    rows={5}
                    style={s.textarea}
                    placeholder={"Walmart\nTarget Corporation\nBest Buy"}
                  />
                </div>
                <div style={{ display: "flex", gap: 20 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-secondary)", cursor: "pointer" }}>
                    <input type="checkbox" checked={discoverWebsites} onChange={(e) => setDiscoverWebsites(e.target.checked)} />
                    Discover websites
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-secondary)", cursor: "pointer" }}>
                    <input type="checkbox" checked={enrich} onChange={(e) => setEnrich(e.target.checked)} />
                    Enrich company data
                  </label>
                </div>
                <button onClick={handleDiscover} disabled={loading} style={{ ...s.btnPrimary, width: "100%", padding: "12px 20px", opacity: loading ? 0.6 : 1 }}>
                  {loading ? "Discovering..." : "Discover Companies"}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ padding: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, color: "var(--danger)", fontSize: 14 }}>
              {error}
            </div>
          )}

          {loading && results.length === 0 && (
            <div style={{ ...s.panel }}>
              <div style={{ padding: 16 }}>
                {[1, 2, 3, 4].map((i) => (
                  <SkeletonRow key={i} />
                ))}
              </div>
            </div>
          )}

          {!loading && results.length === 0 && !error && (
            <EmptyState icon="/" title="Discover Companies" subtitle="Enter company names above to search and enrich your prospect database." />
          )}
        </>
      )}

      {/* ── saved companies filter bar ── */}
      {showSaved && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: "12px 16px",
            }}
          >
            <input
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              placeholder="Filter by industry"
              style={{ ...s.input, width: 180 }}
            />
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              style={{ ...s.input, width: 170, cursor: "pointer" }}
            >
              <option value="">All employee sizes</option>
              <option value="1-50">1 - 50</option>
              <option value="51-200">51 - 200</option>
              <option value="201-1000">201 - 1,000</option>
              <option value="1001-5000">1,001 - 5,000</option>
              <option value="5001-Infinity">5,001+</option>
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-secondary)", cursor: "pointer" }}>
              <input type="checkbox" checked={targetOnly} onChange={(e) => setTargetOnly(e.target.checked)} />
              Target matches only
            </label>
            <button onClick={() => loadSavedCompanies(1)} style={s.btnSecondary}>
              Apply
            </button>
            <button onClick={saveView} style={s.btnSecondary}>
              Save View
            </button>
            {savedViews.length > 0 && (
              <select
                onChange={(e) => {
                  const v = savedViews.find((x) => x.name === e.target.value);
                  if (v) applyView(v);
                }}
                style={{ ...s.input, width: 160, cursor: "pointer" }}
                defaultValue=""
              >
                <option value="" disabled>
                  Saved views
                </option>
                {savedViews.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}

            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
              <button
                onClick={() => setViewMode("table")}
                style={{
                  ...(viewMode === "table" ? s.btnPrimary : s.btnGhost),
                  padding: "6px 10px",
                  fontSize: 13,
                }}
                title="Table view"
              >
                Table
              </button>
              <button
                onClick={() => setViewMode("grid")}
                style={{
                  ...(viewMode === "grid" ? s.btnPrimary : s.btnGhost),
                  padding: "6px 10px",
                  fontSize: 13,
                }}
                title="Card grid view"
              >
                Cards
              </button>
              <div style={{ width: 1, height: 20, background: "var(--border-subtle)", margin: "0 4px" }} />
              <select
                value={density}
                onChange={(e) => {
                  const d = e.target.value as "comfortable" | "compact";
                  setDensity(d);
                  localStorage.setItem("lead-density", d);
                }}
                style={{ ...s.input, width: 120, cursor: "pointer" }}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>

          {loading && (
            <div style={{ ...s.panel }}>
              <div style={{ padding: 16 }}>
                {viewMode === "table"
                  ? [1, 2, 3, 4, 5].map((i) => <SkeletonRow key={i} />)
                  : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16, padding: 8 }}>
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <SkeletonCard key={i} />
                      ))}
                    </div>
                  )}
              </div>
            </div>
          )}

          {!loading && finalCompanies.length === 0 && (
            <EmptyState icon="/" title="No Saved Companies" subtitle="Discover companies to build your prospect database." />
          )}
        </>
      )}

      {/* ── results display ── */}
      {finalCompanies.length > 0 && !loading && (
        <CompanyResults
          companies={finalCompanies}
          total={totalCount}
          page={showSaved ? page : 1}
          pageSize={showSaved ? pageSize : totalCount}
          onPageChange={(p) => loadSavedCompanies(p)}
          density={density}
          onExport={() => exportCompanies(showSaved ? savedCompanies : results)}
          viewMode={viewMode}
          sortField={sortField}
          sortDir={sortDir}
          onToggleSort={toggleSort}
          targetMatchCount={targetMatchCount}
          toast={toast}
        />
      )}
    </div>
  );
}

/* ─── company results (table + grid views) ─── */

function CompanyResults({
  companies,
  total,
  page,
  pageSize,
  onPageChange,
  density,
  onExport,
  viewMode,
  sortField,
  sortDir,
  onToggleSort,
  targetMatchCount,
  toast,
}: {
  companies: DiscoveredCompany[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  density: "comfortable" | "compact";
  onExport: () => void;
  viewMode: "grid" | "table";
  sortField: string;
  sortDir: "asc" | "desc";
  onToggleSort: (f: string) => void;
  targetMatchCount: number;
  toast: ReturnType<typeof useToast>;
}) {
  const totalPages = Math.ceil(total / pageSize);
  const padY = density === "compact" ? 8 : 14;

  const sortIndicator = (field: string) => {
    if (sortField !== field) return "";
    return sortDir === "asc" ? " \u25B2" : " \u25BC";
  };

  const thStyle: React.CSSProperties = {
    padding: `${padY}px 16px`,
    fontSize: 11,
    fontWeight: 600,
    color: "var(--text-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    borderBottom: "1px solid var(--border-subtle)",
    textAlign: "left",
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
  };

  const tdStyle: React.CSSProperties = {
    padding: `${padY}px 16px`,
    fontSize: 13,
    color: "var(--text-secondary)",
    borderBottom: "1px solid var(--border-subtle)",
    verticalAlign: "middle",
  };

  return (
    <div style={s.panel}>
      {/* header bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{total} Companies</span>
          <span style={{ fontSize: 12, color: "var(--success)" }}>{targetMatchCount} match target profile</span>
        </div>
        <button onClick={onExport} style={s.btnSecondary}>
          Export CSV
        </button>
      </div>

      {viewMode === "table" ? (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--bg-tertiary)" }}>
                <th style={thStyle} onClick={() => onToggleSort("name")}>
                  Company{sortIndicator("name")}
                </th>
                <th style={thStyle} onClick={() => onToggleSort("industry")}>
                  Industry{sortIndicator("industry")}
                </th>
                <th style={thStyle} onClick={() => onToggleSort("employee_count")}>
                  Employees{sortIndicator("employee_count")}
                </th>
                <th style={thStyle} onClick={() => onToggleSort("headquarters_city")}>
                  Location{sortIndicator("headquarters_city")}
                </th>
                <th style={thStyle} onClick={() => onToggleSort("target_score")}>
                  Target{sortIndicator("target_score")}
                </th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c, i) => (
                <tr key={i} style={{ transition: "background .1s" }} onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-tertiary)")} onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{c.name}</div>
                    {c.domain && (
                      <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--accent-primary)", textDecoration: "none" }}>
                        {c.domain}
                      </a>
                    )}
                  </td>
                  <td style={tdStyle}>
                    {c.industry ? <span style={s.badge("var(--info)")}>{c.industry}</span> : <span style={{ color: "var(--text-tertiary)" }}>--</span>}
                  </td>
                  <td style={tdStyle}>{c.employee_range || c.employee_count || "--"}</td>
                  <td style={{ ...tdStyle, fontSize: 12 }}>{[c.headquarters_city, c.headquarters_state].filter(Boolean).join(", ") || "--"}</td>
                  <td style={tdStyle}>
                    <span style={s.badge(c.is_target_profile ? "var(--success)" : "var(--text-tertiary)")}>
                      {(c.target_score * 100).toFixed(0)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* ── card grid ── */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: 16,
            padding: 16,
          }}
        >
          {companies.map((c, i) => (
            <div
              key={i}
              style={{
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border-default)",
                borderRadius: 10,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                transition: "border-color .15s, box-shadow .15s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--accent-primary)";
                (e.currentTarget as HTMLElement).style.boxShadow = "0 0 0 1px var(--accent-primary)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)";
                (e.currentTarget as HTMLElement).style.boxShadow = "none";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{c.name}</div>
                  {c.domain && (
                    <a
                      href={`https://${c.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: 12, color: "var(--accent-primary)", textDecoration: "none" }}
                    >
                      {c.domain}
                    </a>
                  )}
                </div>
                <span style={s.badge(c.is_target_profile ? "var(--success)" : "var(--text-tertiary)")}>
                  {(c.target_score * 100).toFixed(0)}%
                </span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {c.industry && <span style={s.badge("var(--info)")}>{c.industry}</span>}
                {(c.employee_range || c.employee_count) && (
                  <span style={s.chip}>{c.employee_range || `${c.employee_count} employees`}</span>
                )}
              </div>

              {c.linkedin_url && (
                <a href={c.linkedin_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--accent-primary)", textDecoration: "none" }}>
                  LinkedIn
                </a>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 4 }}>
                <button
                  style={{ ...s.btnPrimary, padding: "6px 12px", fontSize: 12 }}
                  onClick={() => toast({ title: "Find Contacts", description: `Searching contacts for ${c.name}`, variant: "success" })}
                >
                  Find Contacts
                </button>
                <button
                  style={{ ...s.btnSecondary, padding: "6px 12px", fontSize: 12 }}
                  onClick={() => toast({ title: "Saved", description: `${c.name} saved`, variant: "success" })}
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* pagination */}
      {totalPages > 1 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 16px",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: 13,
            color: "var(--text-tertiary)",
          }}
        >
          <span>
            Page {page} of {totalPages}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => onPageChange(Math.max(1, page - 1))} disabled={page === 1} style={{ ...s.btnGhost, opacity: page === 1 ? 0.4 : 1, padding: "4px 12px" }}>
              Prev
            </button>
            <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} style={{ ...s.btnGhost, opacity: page >= totalPages ? 0.4 : 1, padding: "4px 12px" }}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CONTACTS TAB
   ═══════════════════════════════════════════════════════════════ */

function ContactsTab({
  onRefresh,
  density,
  setDensity,
  toast,
}: {
  onRefresh: () => void;
  density: "comfortable" | "compact";
  setDensity: (d: "comfortable" | "compact") => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [companyName, setCompanyName] = useState("");
  const [companyDomain, setCompanyDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveredContact[]>([]);
  const [savedContacts, setSavedContacts] = useState<DiscoveredContact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [hasEmailFilter, setHasEmailFilter] = useState<string>("any");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25;

  type ContactView = { name: string; hasEmail: string; density: "comfortable" | "compact" };
  const [savedViews, setSavedViews] = useState<ContactView[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem("contact-views");
    return raw ? JSON.parse(raw) : [];
  });

  const loadSavedContacts = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getDiscoveredContacts({
        limit: pageSize,
        offset: (nextPage - 1) * pageSize,
        has_email: hasEmailFilter === "yes" ? true : hasEmailFilter === "no" ? false : undefined,
      });
      setSavedContacts(response.contacts || []);
      setTotal(response.count || 0);
      setPage(nextPage);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDiscover = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!companyName.trim()) {
        setError("Please enter a company name");
        return;
      }
      const response = await discoverContacts({
        company_name: companyName.trim(),
        company_domain: companyDomain.trim() || undefined,
      });
      setResults(response.contacts || []);
      onRefresh();
      toast({ title: "Contacts found", description: `${response.contacts?.length || 0} contacts`, variant: "success" });
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Discovery failed", description: e.message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const exportContacts = (contacts: DiscoveredContact[]) => {
    const csv = [
      "Name,Title,Company,Email,LinkedIn,Seniority",
      ...contacts.map(
        (c) =>
          `"${c.full_name}","${c.title}","${c.company_name}","${c.email || ""}","${c.linkedin_url || ""}","${c.seniority_level || ""}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `contacts-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    toast({ title: "Exported", description: `${contacts.length} rows`, variant: "success" });
  };

  const saveView = () => {
    const view: ContactView = { name: `View ${savedViews.length + 1}`, hasEmail: hasEmailFilter, density };
    const next = [...savedViews, view];
    setSavedViews(next);
    localStorage.setItem("contact-views", JSON.stringify(next));
    toast({ title: "View saved", variant: "success" });
  };

  const applyView = (v: ContactView) => {
    setHasEmailFilter(v.hasEmail);
    setDensity(v.density);
    localStorage.setItem("lead-density", v.density);
    loadSavedContacts(1);
  };

  const buildLinkedInUrl = (c: DiscoveredContact) => {
    if (c.linkedin_url) return c.linkedin_url;
    const nameParts = c.full_name.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    if (nameParts.length >= 2) return `https://www.linkedin.com/in/${nameParts.join("-")}`;
    return null;
  };

  const displayContacts = showSaved ? savedContacts : results;
  const totalCount = showSaved ? total : results.length;
  const totalPages = Math.ceil(totalCount / (showSaved ? pageSize : Math.max(totalCount, 1)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ── mode toggle ── */}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={() => setShowSaved(false)}
          style={!showSaved ? { ...s.btnPrimary, padding: "8px 16px", fontSize: 13 } : { ...s.btnSecondary }}
        >
          Discover New
        </button>
        <button
          onClick={() => {
            setShowSaved(true);
            loadSavedContacts();
          }}
          style={showSaved ? { ...s.btnPrimary, padding: "8px 16px", fontSize: 13 } : { ...s.btnSecondary }}
        >
          Saved Contacts
        </button>
      </div>

      {/* ── discover form ── */}
      {!showSaved && (
        <>
          <div style={s.panel}>
            <div style={s.panelInner}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={s.label}>Company Name *</label>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      style={s.input}
                      placeholder="Acme Corporation"
                    />
                  </div>
                  <div>
                    <label style={s.label}>Company Domain (optional)</label>
                    <input
                      value={companyDomain}
                      onChange={(e) => setCompanyDomain(e.target.value)}
                      style={s.input}
                      placeholder="acme.com"
                    />
                  </div>
                </div>
                <button onClick={handleDiscover} disabled={loading} style={{ ...s.btnPrimary, width: "100%", padding: "12px 20px", opacity: loading ? 0.6 : 1 }}>
                  {loading ? "Searching..." : "Discover Finance Contacts"}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ padding: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, color: "var(--danger)", fontSize: 14 }}>
              {error}
            </div>
          )}

          {loading && results.length === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
              {[1, 2, 3, 4].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {!loading && results.length === 0 && !error && (
            <EmptyState icon="@" title="Find Finance Decision-Makers" subtitle="Enter a company name to discover CFOs, VPs, and finance leaders." />
          )}
        </>
      )}

      {/* ── saved contacts filter bar ── */}
      {showSaved && (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: "12px 16px",
            }}
          >
            <label style={{ fontSize: 13, color: "var(--text-secondary)" }}>Has Email:</label>
            <select value={hasEmailFilter} onChange={(e) => setHasEmailFilter(e.target.value)} style={{ ...s.input, width: 100, cursor: "pointer" }}>
              <option value="any">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
            <button onClick={() => loadSavedContacts(1)} style={s.btnSecondary}>
              Apply
            </button>
            <button onClick={saveView} style={s.btnSecondary}>
              Save View
            </button>
            {savedViews.length > 0 && (
              <select
                onChange={(e) => {
                  const v = savedViews.find((x) => x.name === e.target.value);
                  if (v) applyView(v);
                }}
                style={{ ...s.input, width: 150, cursor: "pointer" }}
                defaultValue=""
              >
                <option value="" disabled>
                  Saved views
                </option>
                {savedViews.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
              <label style={{ fontSize: 13, color: "var(--text-tertiary)" }}>Density</label>
              <select
                value={density}
                onChange={(e) => {
                  const d = e.target.value as "comfortable" | "compact";
                  setDensity(d);
                  localStorage.setItem("lead-density", d);
                }}
                style={{ ...s.input, width: 120, cursor: "pointer" }}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>

          {loading && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {!loading && savedContacts.length === 0 && (
            <EmptyState icon="@" title="No Saved Contacts" subtitle="Discover contacts to build your prospect database." />
          )}
        </>
      )}

      {/* ── results as cards ── */}
      {displayContacts.length > 0 && !loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* header bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 4px",
            }}
          >
            <div style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{totalCount} Contacts</span>
              <span style={{ fontSize: 12, color: "var(--success)" }}>
                {displayContacts.filter((c) => c.email).length} with email
              </span>
            </div>
            <button onClick={() => exportContacts(showSaved ? savedContacts : results)} style={s.btnSecondary}>
              Export CSV
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: 14,
            }}
          >
            {displayContacts.map((c, i) => {
              const linkedIn = buildLinkedInUrl(c);
              return (
                <div
                  key={i}
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 10,
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    transition: "border-color .15s",
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-default)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-subtle)")}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{c.full_name}</div>
                      <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{c.title}</div>
                    </div>
                    <CompletenessIndicator contact={c} />
                  </div>

                  <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{c.company_name}</div>

                  {c.seniority_level && <span style={{ ...s.badge("var(--info)"), alignSelf: "flex-start" }}>{c.seniority_level}</span>}

                  <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                    {c.email ? (
                      <div style={{ fontSize: 13, color: "var(--accent-primary)", fontFamily: "var(--font-mono)" }}>{c.email}</div>
                    ) : (
                      <div style={{ fontSize: 12, color: "var(--text-tertiary)", fontStyle: "italic" }}>No email found</div>
                    )}
                    {linkedIn && (
                      <a
                        href={linkedIn}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: 12, color: "var(--accent-primary)", textDecoration: "none" }}
                      >
                        {c.linkedin_url ? "LinkedIn Profile" : "LinkedIn (estimated)"}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* pagination */}
          {showSaved && totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 4px",
                fontSize: 13,
                color: "var(--text-tertiary)",
              }}
            >
              <span>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => loadSavedContacts(Math.max(1, page - 1))} disabled={page === 1} style={{ ...s.btnGhost, opacity: page === 1 ? 0.4 : 1, padding: "4px 12px" }}>
                  Prev
                </button>
                <button onClick={() => loadSavedContacts(page + 1)} disabled={page >= totalPages} style={{ ...s.btnGhost, opacity: page >= totalPages ? 0.4 : 1, padding: "4px 12px" }}>
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMAIL FINDER TAB
   ═══════════════════════════════════════════════════════════════ */

function EmailFinderTab() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<EmailCandidate[]>([]);
  const [bestGuess, setBestGuess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!firstName.trim() || !lastName.trim() || !domain.trim()) {
        setError("Please fill in all fields");
        return;
      }
      const response = await generateEmailCandidates({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        company_domain: domain.trim(),
        num_patterns: 8,
      });
      setCandidates(response.candidates || []);
      setBestGuess(response.best_guess || null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
  };

  const confidenceColor = (c: number) => {
    if (c >= 0.7) return "var(--success)";
    if (c >= 0.4) return "var(--warning)";
    return "var(--text-tertiary)";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ── input form ── */}
      <div style={s.panel}>
        <div style={s.panelInner}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div>
                <label style={s.label}>First Name</label>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} style={s.input} placeholder="John" />
              </div>
              <div>
                <label style={s.label}>Last Name</label>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} style={s.input} placeholder="Smith" />
              </div>
              <div>
                <label style={s.label}>Company Domain</label>
                <input value={domain} onChange={(e) => setDomain(e.target.value)} style={s.input} placeholder="acme.com" />
              </div>
            </div>
            <button onClick={handleGenerate} disabled={loading} style={{ ...s.btnPrimary, width: "100%", padding: "12px 20px", opacity: loading ? 0.6 : 1 }}>
              {loading ? "Generating..." : "Generate Email Candidates"}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div style={{ padding: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, color: "var(--danger)", fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* ── loading skeleton ── */}
      {loading && candidates.length === 0 && (
        <div style={s.panel}>
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <SkeletonBlock width="40%" height={16} />
                <SkeletonBlock width="15%" height={12} />
                <SkeletonBlock width="20%" height={8} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── best guess ── */}
      {bestGuess && (
        <div
          style={{
            padding: 16,
            background: "rgba(16,185,129,0.06)",
            border: "1px solid rgba(16,185,129,0.2)",
            borderRadius: 10,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--success)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Best Guess
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}>{bestGuess}</div>
          </div>
          <button
            onClick={() => copyEmail(bestGuess)}
            style={{ ...s.btnSecondary, borderColor: "rgba(16,185,129,0.3)", color: "var(--success)" }}
          >
            Copy
          </button>
        </div>
      )}

      {/* ── candidates list ── */}
      {candidates.length > 0 && (
        <div style={s.panel}>
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--border-subtle)",
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            {candidates.length} Email Candidates
          </div>
          {candidates.map((c, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                borderBottom: i < candidates.length - 1 ? "1px solid var(--border-subtle)" : "none",
                transition: "background .1s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-tertiary)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, color: "var(--accent-primary)" }}>{c.email}</span>
                <span style={s.chip}>{c.pattern_used}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {/* confidence bar */}
                <div style={{ width: 80, height: 6, background: "var(--bg-elevated)", borderRadius: 3, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${c.confidence * 100}%`,
                      height: "100%",
                      background: confidenceColor(c.confidence),
                      borderRadius: 3,
                      transition: "width .3s",
                    }}
                  />
                </div>
                <span style={{ fontSize: 12, color: confidenceColor(c.confidence), fontFamily: "var(--font-mono)", minWidth: 36, textAlign: "right" }}>
                  {(c.confidence * 100).toFixed(0)}%
                </span>
                <button onClick={() => copyEmail(c.email)} style={{ ...s.btnGhost, padding: "4px 10px", fontSize: 12 }}>
                  Copy
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── empty state ── */}
      {!loading && candidates.length === 0 && !error && (
        <EmptyState icon="@" title="Email Pattern Generator" subtitle="Generate likely email addresses using common corporate patterns." />
      )}
    </div>
  );
}
