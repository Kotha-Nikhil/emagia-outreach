"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { DemoWorkspaceHint } from "@/components/demo/DemoWorkspaceHint";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import {
  demoLeadGenStatsFallback,
  EMPTY_LEAD_GEN_STATS,
  getDemoDiscoveredCompanies,
  getDemoDiscoveredContacts,
} from "@/lib/demo/workspace-samples";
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
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import clsx from "clsx";
import { Building2, Users, Mail, Download, Save, Copy } from "lucide-react";

function CompletenessIndicator({ contact }: { contact: DiscoveredContact }) {
  const fields = [contact.full_name, contact.title, contact.email, contact.linkedin_url, contact.seniority_level];
  const filled = fields.filter(Boolean).length;
  return (
    <div className="flex gap-1 items-center">
      {[1, 2, 3, 4, 5].map(n => (
        <div key={n} className={clsx("w-2 h-2 rounded-full transition-colors", n <= filled ? "bg-[var(--success)]" : "bg-[var(--bg-input)]")} />
      ))}
      <span className="text-[11px] text-[var(--text-tertiary)] ml-1">{filled}/5</span>
    </div>
  );
}

export default function LeadDiscoveryAgent() {
  const [activeTab, setActiveTab] = useState<"companies" | "contacts" | "email">("companies");
  const [stats, setStats] = useState<LeadGenStats | null>(null);
  const toast = useToast();

  const loadStats = useCallback(async () => {
    try {
      setStats(await getLeadGenStats());
    } catch {
      setStats(isAppDemoEnabled() ? EMPTY_LEAD_GEN_STATS : null);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadStats();
    }, 0);
    return () => clearTimeout(id);
  }, [loadStats]);

  const displayStats = useMemo(
    () => (stats && isAppDemoEnabled() ? demoLeadGenStatsFallback(stats) : stats),
    [stats],
  );

  return (
    <div className="page-enter flex flex-col gap-6">
      <div className="flex justify-between items-start flex-wrap gap-4">
        <div className="flex flex-col gap-2 min-w-0">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Lead Discovery</h1>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">Find companies and finance decision-makers</p>
          </div>
          <DemoWorkspaceHint />
        </div>
        {displayStats && (
          <div className="flex gap-3">
            {[
              { value: displayStats.total_companies, label: "Companies", bg: "var(--card-blue-light)", color: "var(--card-blue)" },
              { value: displayStats.total_contacts, label: "Contacts", bg: "var(--card-purple-light)", color: "var(--card-purple)" },
              { value: displayStats.contacts_with_email, label: "With Email", bg: "var(--success-light)", color: "var(--success)" },
            ].map(item => (
              <div key={item.label} className="px-4 py-2.5 rounded-[var(--radius-md)] min-w-[90px] text-center" style={{ background: item.bg }}>
                <div className="text-xl font-bold font-mono" style={{ color: item.color }}>{item.value}</div>
                <div className="text-[11px] text-[var(--text-tertiary)] uppercase tracking-wide mt-0.5">{item.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Tabs
        tabs={[
          { value: "companies", label: "Companies", icon: <Building2 size={16} /> },
          { value: "contacts", label: "Contacts", icon: <Users size={16} /> },
          { value: "email", label: "Email Finder", icon: <Mail size={16} /> },
        ]}
        value={activeTab}
        onChange={v => setActiveTab(v as typeof activeTab)}
        variant="underline"
      />

      {activeTab === "companies" && <CompaniesTab onRefresh={loadStats} toast={toast} />}
      {activeTab === "contacts" && <ContactsTab onRefresh={loadStats} toast={toast} />}
      {activeTab === "email" && <EmailFinderTab />}
    </div>
  );
}

function CompaniesTab({ onRefresh, toast }: { onRefresh: () => void; toast: ReturnType<typeof useToast> }) {
  const [companyNames, setCompanyNames] = useState("");
  const [discoverWebsites, setDiscoverWebsites] = useState(true);
  const [enrich, setEnrich] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveredCompany[]>([]);
  const [savedCompanies, setSavedCompanies] = useState<DiscoveredCompany[]>([]);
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

  const loadSavedCompanies = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getDiscoveredCompanies({ limit: pageSize, offset: (nextPage - 1) * pageSize, industry: industryFilter || undefined, is_target: targetOnly ? true : undefined });
      setSavedCompanies(response.companies || []); setTotal(response.count || 0); setPage(nextPage);
    } catch (e: unknown) { toast({ title: "Load failed", description: e instanceof Error ? e.message : "Error", variant: "error" }); } finally { setLoading(false); }
  };

  const handleDiscover = async () => {
    setLoading(true);
    try {
      const names = companyNames.split("\n").map(n => n.trim()).filter(Boolean);
      if (names.length === 0) { toast({ title: "Enter company names", variant: "warning" }); return; }
      const response = await discoverCompanies({ company_names: names, discover_websites: discoverWebsites, enrich });
      setResults(response.companies || []); onRefresh();
      toast({ title: "Discovery complete", description: `${response.companies?.length || 0} companies`, variant: "success" });
    } catch (e: unknown) { toast({ title: "Discovery failed", description: e instanceof Error ? e.message : "Error", variant: "error" }); } finally { setLoading(false); }
  };

  const exportCompanies = (companies: DiscoveredCompany[]) => {
    const csv = ["Name,Domain,Industry,Employees,Revenue,Location,LinkedIn,Target Score", ...companies.map(c => `"${c.name}","${c.domain || ""}","${c.industry || ""}","${c.employee_range || c.employee_count || ""}","${c.revenue_range || c.revenue_usd || ""}","${[c.headquarters_city, c.headquarters_state, c.headquarters_country].filter(Boolean).join(", ")}","${c.linkedin_url || ""}",${c.target_score?.toFixed(2) || 0}`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `companies-${new Date().toISOString().split("T")[0]}.csv`; a.click();
    toast({ title: "Exported", description: `${companies.length} rows`, variant: "success" });
  };

  const sorted = useMemo(() => {
    const list = showSaved ? savedCompanies : results;
    if (!sortField) return list;
    return [...list].sort((a, b) => {
      const key = sortField as keyof DiscoveredCompany;
      const av = a[key] ?? ""; const bv = b[key] ?? "";
      if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av;
      return sortDir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }, [showSaved, savedCompanies, results, sortField, sortDir]);

  const toggleSort = (field: string) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const employeeFilteredCompanies = useMemo(() => {
    if (!employeeFilter) return sorted;
    const [minStr, maxStr] = employeeFilter.split("-");
    const min = parseInt(minStr) || 0; const max = parseInt(maxStr) || Infinity;
    return sorted.filter(c => { const count = c.employee_count || 0; return count >= min && count <= max; });
  }, [sorted, employeeFilter]);

  const finalCompanies = employeeFilter ? employeeFilteredCompanies : sorted;
  const totalCount = showSaved ? total : results.length;
  const targetMatchCount = finalCompanies.filter(c => c.is_target_profile).length;
  const totalPages = Math.ceil(totalCount / pageSize);
  const sortIndicator = (field: string) => sortField !== field ? "" : sortDir === "asc" ? " ▲" : " ▼";

  return (
    <div className="flex flex-col gap-5">
      <Tabs tabs={[{ value: "discover", label: "Discover New" }, { value: "saved", label: "Saved Companies" }]} value={showSaved ? "saved" : "discover"} onChange={v => { setShowSaved(v === "saved"); if (v === "saved") loadSavedCompanies(); }} variant="pill" />

      {!showSaved && (
        <>
          <Card hover={false}>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-primary)] block mb-1.5">Company Names (one per line)</label>
                <textarea value={companyNames} onChange={e => setCompanyNames(e.target.value)} rows={5} placeholder={"Walmart\nTarget Corporation\nBest Buy"} className="w-full bg-[var(--bg-input)] border border-transparent rounded-[var(--radius-md)] px-3 py-2.5 text-sm text-[var(--text-primary)] resize-y focus:outline-none focus:border-[var(--border-input-focus)] focus:ring-3 focus:ring-[var(--accent-primary-subtle)]" />
              </div>
              <div className="flex gap-5">
                <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer">
                  <input type="checkbox" checked={discoverWebsites} onChange={e => setDiscoverWebsites(e.target.checked)} className="accent-[var(--accent-primary)]" /> Discover websites
                </label>
                <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer">
                  <input type="checkbox" checked={enrich} onChange={e => setEnrich(e.target.checked)} className="accent-[var(--accent-primary)]" /> Enrich data
                </label>
              </div>
              <Button onClick={handleDiscover} disabled={loading} loading={loading} variant="primary" className="w-full h-12">
                {loading ? "Discovering..." : "Discover Companies"}
              </Button>
              {isAppDemoEnabled() && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full h-10 text-[13px]"
                  onClick={() => {
                    setResults(getDemoDiscoveredCompanies());
                    toast({ title: "Sample companies loaded", description: "Client-side preview only — not saved to your DB.", variant: "info" });
                  }}
                >
                  Load sample companies
                </Button>
              )}
            </div>
          </Card>
          {loading && results.length === 0 && <div className="flex flex-col gap-2">{[1,2,3,4].map(i => <Skeleton key={i} height={48} className="rounded-[var(--radius-md)]" />)}</div>}
          {!loading && results.length === 0 && <EmptyState icon={Building2} title="Discover Companies" description="Enter company names above to search and enrich your prospect database." />}
        </>
      )}

      {showSaved && (
        <>
          <Card hover={false} className="!p-3 flex items-center gap-3 flex-wrap">
            <Input value={industryFilter} onChange={e => setIndustryFilter(e.target.value)} placeholder="Filter industry" className="!w-44 !h-9" />
            <Select options={[{ value: "", label: "All sizes" }, { value: "1-50", label: "1-50" }, { value: "51-200", label: "51-200" }, { value: "201-1000", label: "201-1K" }, { value: "1001-5000", label: "1K-5K" }, { value: "5001-Infinity", label: "5K+" }]} value={employeeFilter} onChange={setEmployeeFilter} className="w-32" />
            <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer">
              <input type="checkbox" checked={targetOnly} onChange={e => setTargetOnly(e.target.checked)} className="accent-[var(--accent-primary)]" /> Targets only
            </label>
            <Button onClick={() => loadSavedCompanies(1)} variant="secondary" size="sm">Apply</Button>
            <div className="ml-auto">
              <Tabs tabs={[{ value: "table", label: "Table" }, { value: "grid", label: "Cards" }]} value={viewMode} onChange={v => setViewMode(v as "grid" | "table")} variant="segment" />
            </div>
          </Card>
          {loading && <div className="flex flex-col gap-2">{[1,2,3,4].map(i => <Skeleton key={i} height={48} className="rounded-[var(--radius-md)]" />)}</div>}
          {!loading && finalCompanies.length === 0 && <EmptyState icon={Building2} title="No Saved Companies" description="Discover companies to build your prospect database." />}
        </>
      )}

      {finalCompanies.length > 0 && !loading && (
        <Card hover={false} className="!p-0 overflow-hidden">
          <div className="flex justify-between items-center px-4 py-3 border-b border-[var(--border-light)]">
            <div className="flex gap-4 items-baseline">
              <span className="text-sm font-semibold text-[var(--text-primary)]">{totalCount} Companies</span>
              <span className="text-xs text-[var(--success)]">{targetMatchCount} match target</span>
            </div>
            <Button onClick={() => exportCompanies(showSaved ? savedCompanies : results)} variant="ghost" size="sm"><Download size={14} /> Export</Button>
          </div>

          {viewMode === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead><tr className="bg-[var(--bg-input)]">
                  {[{f:"name",l:"Company"},{f:"industry",l:"Industry"},{f:"employee_count",l:"Employees"},{f:"headquarters_city",l:"Location"},{f:"target_score",l:"Target"}].map(col => (
                    <th key={col.f} onClick={() => toggleSort(col.f)} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--text-tertiary)] cursor-pointer select-none whitespace-nowrap">{col.l}{sortIndicator(col.f)}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-[var(--border-light)]">
                  {finalCompanies.map((c, i) => (
                    <tr key={i} className="hover:bg-[#F8F9FC] transition-colors">
                      <td className="px-4 py-3"><div className="font-semibold text-[var(--text-primary)]">{c.name}</div>{c.domain && <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent-primary)] hover:underline">{c.domain}</a>}</td>
                      <td className="px-4 py-3">{c.industry ? <Badge variant="info">{c.industry}</Badge> : <span className="text-[var(--text-tertiary)]">--</span>}</td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{c.employee_range || c.employee_count || "--"}</td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{[c.headquarters_city, c.headquarters_state].filter(Boolean).join(", ") || "--"}</td>
                      <td className="px-4 py-3"><Badge variant={c.is_target_profile ? "success" : "default"}>{(c.target_score * 100).toFixed(0)}%</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
              {finalCompanies.map((c, i) => (
                <Card key={i} className="!p-5 flex flex-col gap-2.5">
                  <div className="flex justify-between items-start">
                    <div><div className="text-[15px] font-semibold text-[var(--text-primary)]">{c.name}</div>{c.domain && <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent-primary)] hover:underline">{c.domain}</a>}</div>
                    <Badge variant={c.is_target_profile ? "success" : "default"}>{(c.target_score * 100).toFixed(0)}%</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">{c.industry && <Badge variant="info">{c.industry}</Badge>}{(c.employee_range || c.employee_count) && <span className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-input)] px-2 py-0.5 rounded-full">{c.employee_range || `${c.employee_count} emp`}</span>}</div>
                  <div className="flex gap-2 mt-auto pt-1">
                    <Button size="sm" variant="primary" onClick={() => toast({ title: "Find Contacts", description: `Searching for ${c.name}`, variant: "success" })}>Find Contacts</Button>
                    <Button size="sm" variant="ghost" onClick={() => toast({ title: "Saved", variant: "success" })}><Save size={14} /></Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {showSaved && totalPages > 1 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-[var(--border-light)] text-[13px] text-[var(--text-tertiary)]">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button onClick={() => loadSavedCompanies(Math.max(1, page - 1))} disabled={page === 1} variant="ghost" size="sm">Prev</Button>
                <Button onClick={() => loadSavedCompanies(page + 1)} disabled={page >= totalPages} variant="ghost" size="sm">Next</Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function ContactsTab({ onRefresh, toast }: { onRefresh: () => void; toast: ReturnType<typeof useToast> }) {
  const [companyName, setCompanyName] = useState("");
  const [companyDomain, setCompanyDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveredContact[]>([]);
  const [savedContacts, setSavedContacts] = useState<DiscoveredContact[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [hasEmailFilter, setHasEmailFilter] = useState<string>("any");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25;

  const loadSavedContacts = async (targetPage?: number) => {
    const nextPage = targetPage ?? page;
    setLoading(true);
    try {
      const response = await getDiscoveredContacts({ limit: pageSize, offset: (nextPage - 1) * pageSize, has_email: hasEmailFilter === "yes" ? true : hasEmailFilter === "no" ? false : undefined });
      setSavedContacts(response.contacts || []); setTotal(response.count || 0); setPage(nextPage);
    } catch (e: unknown) { toast({ title: "Load failed", description: e instanceof Error ? e.message : "Error", variant: "error" }); } finally { setLoading(false); }
  };

  const handleDiscover = async () => {
    setLoading(true);
    try {
      if (!companyName.trim()) { toast({ title: "Enter a company name", variant: "warning" }); return; }
      const response = await discoverContacts({ company_name: companyName.trim(), company_domain: companyDomain.trim() || undefined });
      setResults(response.contacts || []); onRefresh();
      toast({ title: "Contacts found", description: `${response.contacts?.length || 0} contacts`, variant: "success" });
    } catch (e: unknown) { toast({ title: "Discovery failed", description: e instanceof Error ? e.message : "Error", variant: "error" }); } finally { setLoading(false); }
  };

  const exportContacts = (contacts: DiscoveredContact[]) => {
    const csv = ["Name,Title,Company,Email,LinkedIn,Seniority", ...contacts.map(c => `"${c.full_name}","${c.title}","${c.company_name}","${c.email || ""}","${c.linkedin_url || ""}","${c.seniority_level || ""}"`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `contacts-${new Date().toISOString().split("T")[0]}.csv`; a.click();
    toast({ title: "Exported", description: `${contacts.length} rows`, variant: "success" });
  };

  const buildLinkedInUrl = (c: DiscoveredContact) => {
    if (c.linkedin_url) return c.linkedin_url;
    const parts = c.full_name.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? `https://www.linkedin.com/in/${parts.join("-")}` : null;
  };

  const displayContacts = showSaved ? savedContacts : results;
  const totalCount = showSaved ? total : results.length;
  const totalPages = Math.ceil(totalCount / (showSaved ? pageSize : Math.max(totalCount, 1)));

  return (
    <div className="flex flex-col gap-5">
      <Tabs tabs={[{ value: "discover", label: "Discover New" }, { value: "saved", label: "Saved Contacts" }]} value={showSaved ? "saved" : "discover"} onChange={v => { setShowSaved(v === "saved"); if (v === "saved") loadSavedContacts(); }} variant="pill" />

      {!showSaved && (
        <>
          <Card hover={false}>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Company Name *" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Acme Corporation" />
                <Input label="Company Domain (optional)" value={companyDomain} onChange={e => setCompanyDomain(e.target.value)} placeholder="acme.com" />
              </div>
              <Button onClick={handleDiscover} disabled={loading} loading={loading} variant="primary" className="w-full h-12">
                {loading ? "Searching..." : "Discover Finance Contacts"}
              </Button>
              {isAppDemoEnabled() && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full h-10 text-[13px]"
                  onClick={() => {
                    setResults(getDemoDiscoveredContacts());
                    toast({ title: "Sample contacts loaded", description: "Client-side preview — not saved.", variant: "info" });
                  }}
                >
                  Load sample contacts
                </Button>
              )}
            </div>
          </Card>
          {loading && results.length === 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} height={120} className="rounded-[var(--radius-lg)]" />)}</div>}
          {!loading && results.length === 0 && <EmptyState icon={Users} title="Find Finance Decision-Makers" description="Enter a company name to discover CFOs, VPs, and finance leaders." />}
        </>
      )}

      {showSaved && (
        <>
          <Card hover={false} className="!p-3 flex items-center gap-3 flex-wrap">
            <Select options={[{ value: "any", label: "Any email" }, { value: "yes", label: "Has email" }, { value: "no", label: "No email" }]} value={hasEmailFilter} onChange={setHasEmailFilter} className="w-32" />
            <Button onClick={() => loadSavedContacts(1)} variant="secondary" size="sm">Apply</Button>
          </Card>
          {loading && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} height={120} className="rounded-[var(--radius-lg)]" />)}</div>}
          {!loading && savedContacts.length === 0 && <EmptyState icon={Users} title="No Saved Contacts" description="Discover contacts to build your database." />}
        </>
      )}

      {displayContacts.length > 0 && !loading && (
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-4 items-baseline">
              <span className="text-sm font-semibold text-[var(--text-primary)]">{totalCount} Contacts</span>
              <span className="text-xs text-[var(--success)]">{displayContacts.filter(c => c.email).length} with email</span>
            </div>
            <Button onClick={() => exportContacts(showSaved ? savedContacts : results)} variant="ghost" size="sm"><Download size={14} /> Export</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {displayContacts.map((c, i) => {
              const linkedIn = buildLinkedInUrl(c);
              return (
                <Card key={i} className="!p-5 flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <div><div className="text-[15px] font-semibold text-[var(--text-primary)]">{c.full_name}</div><div className="text-[13px] text-[var(--text-secondary)] mt-0.5">{c.title}</div></div>
                    <CompletenessIndicator contact={c} />
                  </div>
                  <div className="text-xs text-[var(--text-tertiary)]">{c.company_name}</div>
                  {c.seniority_level && <Badge variant="info" className="self-start">{c.seniority_level}</Badge>}
                  <div className="flex flex-col gap-1 mt-1">
                    {c.email ? <span className="text-[13px] text-[var(--accent-primary)] font-mono">{c.email}</span> : <span className="text-xs text-[var(--text-tertiary)] italic">No email found</span>}
                    {linkedIn && <a href={linkedIn} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent-primary)] hover:underline">{c.linkedin_url ? "LinkedIn Profile" : "LinkedIn (estimated)"}</a>}
                  </div>
                </Card>
              );
            })}
          </div>
          {showSaved && totalPages > 1 && (
            <div className="flex justify-between items-center text-[13px] text-[var(--text-tertiary)]">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2"><Button onClick={() => loadSavedContacts(Math.max(1, page - 1))} disabled={page === 1} variant="ghost" size="sm">Prev</Button><Button onClick={() => loadSavedContacts(page + 1)} disabled={page >= totalPages} variant="ghost" size="sm">Next</Button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EmailFinderTab() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<EmailCandidate[]>([]);
  const [bestGuess, setBestGuess] = useState<string | null>(null);
  const toast = useToast();

  const handleGenerate = async () => {
    setLoading(true);
    try {
      if (!firstName.trim() || !lastName.trim() || !domain.trim()) { toast({ title: "Fill all fields", variant: "warning" }); return; }
      const response = await generateEmailCandidates({ first_name: firstName.trim(), last_name: lastName.trim(), company_domain: domain.trim(), num_patterns: 8 });
      setCandidates(response.candidates || []); setBestGuess(response.best_guess || null);
    } catch (e: unknown) { toast({ title: "Error", description: e instanceof Error ? e.message : "Error", variant: "error" }); } finally { setLoading(false); }
  };

  const copyEmail = (email: string) => { navigator.clipboard.writeText(email); toast({ title: "Copied", variant: "success" }); };
  const confidenceColor = (c: number) => c >= 0.7 ? "var(--success)" : c >= 0.4 ? "var(--warning)" : "var(--text-tertiary)";

  return (
    <div className="flex flex-col gap-5">
      <Card hover={false}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="John" />
            <Input label="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Smith" />
            <Input label="Company Domain" value={domain} onChange={e => setDomain(e.target.value)} placeholder="acme.com" />
          </div>
          <Button onClick={handleGenerate} disabled={loading} loading={loading} variant="primary" className="w-full h-12">
            {loading ? "Generating..." : "Generate Email Candidates"}
          </Button>
        </div>
      </Card>

      {loading && candidates.length === 0 && <div className="flex flex-col gap-2">{[1,2,3,4].map(i => <Skeleton key={i} height={32} className="rounded-[var(--radius-sm)]" />)}</div>}

      {bestGuess && (
        <div className="flex justify-between items-center p-4 rounded-[var(--radius-md)] bg-[var(--success-light)] border border-[var(--success)]/20">
          <div>
            <div className="text-[12px] font-semibold text-[var(--success)] uppercase tracking-wide mb-1">Best Guess</div>
            <div className="text-lg font-semibold text-[var(--text-primary)] font-mono">{bestGuess}</div>
          </div>
          <Button onClick={() => copyEmail(bestGuess)} variant="secondary" size="sm"><Copy size={14} /> Copy</Button>
        </div>
      )}

      {candidates.length > 0 && (
        <Card hover={false} className="!p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-light)] text-sm font-semibold text-[var(--text-primary)]">{candidates.length} Email Candidates</div>
          {candidates.map((c, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-light)] last:border-b-0 hover:bg-[#F8F9FC] transition-colors">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm text-[var(--accent-primary)]">{c.email}</span>
                <span className="text-xs bg-[var(--bg-input)] text-[var(--text-tertiary)] px-2 py-0.5 rounded-full">{c.pattern_used}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-20 h-1.5 rounded-full bg-[var(--bg-input)] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${c.confidence * 100}%`, background: confidenceColor(c.confidence) }} />
                </div>
                <span className="text-xs font-mono min-w-[36px] text-right" style={{ color: confidenceColor(c.confidence) }}>{(c.confidence * 100).toFixed(0)}%</span>
                <Button onClick={() => copyEmail(c.email)} variant="ghost" size="sm"><Copy size={14} /></Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {!loading && candidates.length === 0 && <EmptyState icon={Mail} title="Email Pattern Generator" description="Generate likely email addresses using common corporate patterns." />}
    </div>
  );
}
