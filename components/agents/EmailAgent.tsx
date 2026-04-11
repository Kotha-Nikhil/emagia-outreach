"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { DemoWorkspaceHint } from "@/components/demo/DemoWorkspaceHint";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import {
  clearAgentsBannerDismissed,
  dismissAgentsBannerThisSession,
  isAgentsBannerDismissedThisSession,
} from "@/lib/demo/agents-banner-session";
import {
  DEMO_AGENT_EMAIL_TEMPLATES_FALLBACK,
  DEMO_AGENT_PRODUCTS_FALLBACK,
  coerceAgentEmailTemplateKey,
  coerceAgentProductKey,
} from "@/lib/demo/agent-catalog-fallback";
import {
  DEMO_PROSPECT_BULK_COUNT,
  getDemoProspectBulkRows,
  mergeLocalDemoProspects,
} from "@/lib/demo/workspace-samples";
import {
  generateEmail,
  uploadCSV,
  getSavedProspects,
  saveProspect,
  saveProspectsBulk,
  getProducts,
  getEmailTemplates,
  getGmailStatus,
  getGmailAuthUrl,
  createGmailDrafts,
  disconnectGmail,
  type EmailDraft,
  type SavedProspect,
  type Product,
  type Template,
} from "@/lib/api/agents";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { ProspectList } from "./shared/ProspectList";
import { CSVUpload } from "./shared/CSVUpload";
import { Mail, Copy, Send, RefreshCw, ChevronDown, Wifi, WifiOff } from "lucide-react";

export default function EmailAgent() {
  const [prospects, setProspects] = useState<SavedProspect[]>([]);
  const prospectsRef = useRef<SavedProspect[]>([]);
  prospectsRef.current = prospects;
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState<Array<{ prospect: SavedProspect; draft: EmailDraft; copied: boolean }>>([]);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState("receivables_management");
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [customContext, setCustomContext] = useState("");
  const [inputMode, setInputMode] = useState<"list" | "add" | "csv">("list");
  const [previewIndex, setPreviewIndex] = useState<number>(0);
  const [conversationStage, setConversationStage] = useState("not_contacted");
  const [replyMode, setReplyMode] = useState(false);
  const [threadSummary, setThreadSummary] = useState("");
  const [optOutNote] = useState("");
  const [validateBeforeSend, setValidateBeforeSend] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [agentsApiUnreachableBanner, setAgentsApiUnreachableBanner] = useState(false);
  const toast = useToast();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([
        getSavedProspects(),
        getProducts(),
        getEmailTemplates(),
        getGmailStatus(),
      ]);
      const [pRes, prodRes, tmplRes, gmailRes] = settled;

      if (pRes.status === "fulfilled") setProspects(pRes.value);
      else setProspects([]);

      let nextProducts = prodRes.status === "fulfilled" ? prodRes.value : [];
      let nextTemplates = tmplRes.status === "fulfilled" ? tmplRes.value : [];
      if (isAppDemoEnabled()) {
        if (nextProducts.length === 0) nextProducts = DEMO_AGENT_PRODUCTS_FALLBACK;
        if (nextTemplates.length === 0) nextTemplates = DEMO_AGENT_EMAIL_TEMPLATES_FALLBACK;
      }
      setProducts(nextProducts);
      setTemplates(nextTemplates);

      if (gmailRes.status === "fulfilled") {
        setGmailConnected(gmailRes.value.connected);
        setGmailEmail(gmailRes.value.email || null);
      } else {
        setGmailConnected(false);
        setGmailEmail(null);
      }

      const failed = settled.filter((r) => r.status === "rejected");
      const allFailed = failed.length === settled.length;
      if (failed.length === 0) {
        clearAgentsBannerDismissed();
        setAgentsApiUnreachableBanner(false);
      } else if (allFailed && isAppDemoEnabled() && !isAgentsBannerDismissedThisSession()) {
        setAgentsApiUnreachableBanner(true);
      } else {
        setAgentsApiUnreachableBanner(false);
        toast({
          title: allFailed ? "Could not reach agents API" : "Some data could not load",
          description:
            "Start the Python agents server (e.g. npm run agents:dev or uvicorn on port 8000). Gmail and saved prospects need it.",
          variant: "warning",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setSelectedProduct((k) => coerceAgentProductKey(k, products));
  }, [products]);

  useEffect(() => {
    setSelectedTemplate((k) => coerceAgentEmailTemplateKey(k, templates));
  }, [templates]);

  const seedDemoProspects = useCallback(async () => {
    setLoading(true);
    try {
      const r = await saveProspectsBulk(getDemoProspectBulkRows());
      setProspects(await getSavedProspects());
      toast({
        title: "Sample prospects added",
        description: `${r.created} new rows saved (${DEMO_PROSPECT_BULK_COUNT} in the demo batch).`,
        variant: "success",
      });
    } catch (e: unknown) {
      if (isAppDemoEnabled()) {
        const { next, added } = mergeLocalDemoProspects(prospectsRef.current);
        setProspects(next);
        if (added === 0) {
          toast({
            title: "Sample prospects already in list",
            variant: "info",
          });
        } else if (agentsApiUnreachableBanner) {
          toast({
            title: "Sample prospects added locally",
            description:
              "They appear in your list for this session only until the backend is running — the banner above has the fix.",
            variant: "info",
          });
        } else {
          toast({
            title: "Sample prospects added (this browser only)",
            description:
              "The agents API is not running or returned an error, so these rows were not saved on the server. Run npm run agents:dev (or uvicorn on port 8000) to persist them.",
            variant: "warning",
          });
        }
      } else {
        toast({
          title: "Could not add sample prospects",
          description:
            e instanceof Error ? e.message : "Enable demo mode or start the agents API on port 8000.",
          variant: "error",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [toast, agentsApiUnreachableBanner]);

  const handleAddProspect = async () => {
    const name = nameRef.current?.value?.trim();
    const email = emailRef.current?.value?.trim();
    if (!name || !email) { toast({ title: "Name and email are required", variant: "error" }); return; }
    try {
      const saved = await saveProspect({ name, email, company: companyRef.current?.value?.trim(), title: titleRef.current?.value?.trim(), source: "manual" });
      setProspects([saved, ...prospects]);
      setInputMode("list");
      toast({ title: "Prospect added", variant: "success" });
    } catch (e: unknown) {
      toast({ title: "Add failed", description: e instanceof Error ? e.message : "Unknown error", variant: "error" });
    }
  };

  const handleGenerate = async () => {
    const selected = prospects.filter(p => selectedIds.has(p.id) && p.email);
    if (!selected.length) { toast({ title: "Select prospects with email addresses", variant: "warning" }); return; }
    setGenerating(true);
    const newDrafts: typeof drafts = [];
    for (const prospect of selected) {
      try {
        const output = await generateEmail({
          prospect_record: { id: prospect.id, name: prospect.name, email: prospect.email, title: prospect.title },
          company_context: { name: prospect.company || "Unknown", industry: prospect.industry },
          conversation_stage: conversationStage,
          product_key: selectedProduct,
          template_key: selectedTemplate,
          custom_message: customContext || undefined,
          last_email_thread_summary: replyMode && threadSummary ? threadSummary : undefined,
          opt_out_note: optOutNote || undefined,
          validate_before_send: validateBeforeSend,
        });
        newDrafts.push({ prospect, draft: { to: prospect.email || "", subject: output.subject_line, body_text: output.body_text, body_html: output.body_html }, copied: false });
      } catch (e: unknown) {
        newDrafts.push({ prospect, draft: { to: prospect.email || "", subject: "Error", body_text: e instanceof Error ? e.message : "Unknown error" }, copied: false });
      }
    }
    setDrafts(newDrafts);
    setPreviewIndex(0);
    setGenerating(false);
    toast({ title: "Generated", description: `${newDrafts.length} emails`, variant: "success" });
  };

  const handleSendToGmail = async () => {
    if (!gmailConnected) { toast({ title: "Connect Gmail first", variant: "warning" }); return; }
    setLoading(true);
    try {
      const result = await createGmailDrafts(drafts.map(d => d.draft).filter(d => d.to));
      toast({ title: "Gmail drafts created", description: `${result.created} drafts`, variant: "success" });
    } catch (e: unknown) {
      toast({ title: "Gmail error", description: e instanceof Error ? e.message : "Unknown error", variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const copyDraft = (idx: number) => {
    const d = drafts[idx].draft;
    navigator.clipboard.writeText(`Subject: ${d.subject}\n\n${d.body_text}`);
    const u = [...drafts]; u[idx].copied = true; setDrafts(u);
  };

  const toggleSelect = (id: number) => {
    const s = new Set(selectedIds);
    if (s.has(id)) s.delete(id); else s.add(id);
    setSelectedIds(s);
  };

  const currentDraft = drafts[previewIndex] || null;

  if (loading && !prospects.length) {
    return (
      <div className="page-enter flex flex-col gap-6">
        <Skeleton height={32} width={240} />
        <div className="flex gap-5">
          <div className="w-[45%] flex flex-col gap-4">
            <Skeleton height={200} className="rounded-[var(--radius-lg)]" />
            <Skeleton height={300} className="rounded-[var(--radius-lg)]" />
          </div>
          <Skeleton className="flex-1 rounded-[var(--radius-lg)]" height={500} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-col gap-2 min-w-0 max-w-xl">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Email Campaign Agent</h1>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">Generate and send professional B2B emails</p>
          </div>
          <DemoWorkspaceHint />
        </div>
        {gmailConnected ? (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[var(--success-light)] text-[var(--success)] text-sm font-medium">
            <Wifi size={14} />
            <span>{gmailEmail}</span>
            <button onClick={() => disconnectGmail().then(() => { setGmailConnected(false); setGmailEmail(null); })} className="text-[var(--danger)] text-[11px] hover:underline cursor-pointer bg-transparent border-none">
              Disconnect
            </button>
          </div>
        ) : (
          <Button onClick={async () => { const { auth_url } = await getGmailAuthUrl(); window.location.href = auth_url; }} variant="primary" size="sm">
            <WifiOff size={14} /> Connect Gmail
          </Button>
        )}
      </div>

      {agentsApiUnreachableBanner && (
        <Card hover={false} className="!p-4 bg-[var(--bg-input)] border-[var(--border-light)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-sm text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">Backend optional in demo.</span> The Python agents
              service is not running — sample prospects and the rest of this page still work. For Gmail, saved prospects
              to the server, and AI generation, run{" "}
              <code className="text-xs bg-[var(--bg-card)] px-1 rounded border border-[var(--border-light)]">
                npm run agents:dev
              </code>
              .
            </p>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button type="button" variant="outline" size="sm" loading={loading} onClick={() => void loadData()}>
                Retry
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  dismissAgentsBannerThisSession();
                  setAgentsApiUnreachableBanner(false);
                }}
              >
                Dismiss for this session
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Split Layout */}
      <div className="flex flex-col lg:flex-row gap-5 min-h-0">
        {/* Left Panel */}
        <div className="lg:w-[45%] shrink-0 flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-200px)]">
          {/* Prospects */}
          <Card hover={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-sm font-semibold text-[var(--text-primary)]">Prospects ({prospects.length})</span>
              <div className="flex flex-wrap items-center gap-2">
                {isAppDemoEnabled() && inputMode === "list" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-8"
                    loading={loading}
                    onClick={() => void seedDemoProspects()}
                  >
                    + {DEMO_PROSPECT_BULK_COUNT} sample prospects
                  </Button>
                )}
                <Tabs
                  tabs={[{ value: "list", label: "List" }, { value: "add", label: "Add" }, { value: "csv", label: "CSV" }]}
                  value={inputMode}
                  onChange={(v) => setInputMode(v as "list" | "add" | "csv")}
                  variant="segment"
                />
              </div>
            </div>

            {inputMode === "list" && prospects.length > 0 && (
              <ProspectList
                prospects={prospects}
                selectedIds={selectedIds}
                onToggle={toggleSelect}
                onSelectAll={() => setSelectedIds(new Set(prospects.filter(p => p.email).map(p => p.id)))}
                onSelectNone={() => setSelectedIds(new Set())}
                filterField="email"
                disabledWithout="email"
              />
            )}
            {inputMode === "list" && !prospects.length && (
              <div className="flex flex-col items-center gap-3 py-8 text-[13px] text-[var(--text-tertiary)]">
                <span>No prospects yet. Add manually, upload CSV, or use sample prospects above.</span>
                {isAppDemoEnabled() && (
                  <Button type="button" variant="secondary" size="sm" loading={loading} onClick={() => void seedDemoProspects()}>
                    Load {DEMO_PROSPECT_BULK_COUNT} sample prospects
                  </Button>
                )}
              </div>
            )}
            {inputMode === "add" && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input ref={nameRef} label="Name *" placeholder="John Smith" />
                  <Input ref={emailRef} label="Email *" type="email" placeholder="john@acme.com" />
                  <Input ref={companyRef} label="Company" placeholder="Acme Corp" />
                  <Input ref={titleRef} label="Title" placeholder="VP Sales" />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleAddProspect} variant="primary" size="sm">Save</Button>
                  <Button onClick={() => setInputMode("list")} variant="secondary" size="sm">Cancel</Button>
                </div>
              </div>
            )}
            {inputMode === "csv" && (
              <CSVUpload
                onUpload={async (f) => {
                  const r = await uploadCSV(f);
                  if (r.prospects?.length) {
                    await saveProspectsBulk(r.prospects.map(p => ({ ...p, source: "csv" })));
                    setProspects(await getSavedProspects());
                    toast({ title: `Imported ${r.prospects.length} prospects`, variant: "success" });
                    setInputMode("list");
                  }
                }}
              />
            )}
          </Card>

          {/* Settings */}
          <Card hover={false}>
            <span className="text-sm font-semibold text-[var(--text-primary)] block mb-3">Email Settings</span>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Product"
                options={products.map(p => ({ value: p.key, label: p.name }))}
                value={selectedProduct}
                onChange={setSelectedProduct}
              />
              <Select
                label="Template"
                options={templates.map(t => ({ value: t.key, label: t.name }))}
                value={selectedTemplate}
                onChange={setSelectedTemplate}
              />
            </div>
            <div className="mt-3">
              <Select
                label="Conversation Stage"
                options={[
                  { value: "not_contacted", label: "Not contacted" },
                  { value: "follow_up", label: "Follow-up" },
                  { value: "reengage", label: "Re-engage" },
                ]}
                value={conversationStage}
                onChange={setConversationStage}
              />
            </div>

            <div className="mt-3 flex items-center gap-6">
              <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer">
                <input type="checkbox" checked={replyMode} onChange={(e) => setReplyMode(e.target.checked)} className="accent-[var(--accent-primary)]" />
                Reply mode
              </label>
              <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] cursor-pointer">
                <input type="checkbox" checked={validateBeforeSend} onChange={(e) => setValidateBeforeSend(e.target.checked)} className="accent-[var(--accent-primary)]" />
                Validate before send
              </label>
            </div>

            {replyMode && (
              <div className="mt-3">
                <label className="text-xs font-medium text-[var(--text-primary)] block mb-1">Last thread summary</label>
                <textarea value={threadSummary} onChange={e => setThreadSummary(e.target.value)} rows={3} placeholder="Paste the customer's reply or summarize..." className="w-full bg-[var(--bg-input)] border border-transparent rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--text-primary)] resize-none focus:outline-none focus:border-[var(--border-input-focus)] focus:ring-3 focus:ring-[var(--accent-primary-subtle)]" />
              </div>
            )}

            <div className="mt-3">
              <label className="text-xs font-medium text-[var(--text-primary)] block mb-1">Custom Context</label>
              <textarea value={customContext} onChange={e => setCustomContext(e.target.value)} rows={2} placeholder="Specific talking points..." className="w-full bg-[var(--bg-input)] border border-transparent rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--text-primary)] resize-none focus:outline-none focus:border-[var(--border-input-focus)] focus:ring-3 focus:ring-[var(--accent-primary-subtle)]" />
            </div>

            <Button onClick={handleGenerate} disabled={generating || selectedIds.size === 0} loading={generating} variant="primary" className="w-full h-12 mt-4">
              {generating ? "Generating..." : `Generate ${selectedIds.size} Email${selectedIds.size !== 1 ? "s" : ""}`}
            </Button>
          </Card>

          {/* Context collapsible */}
          <Card hover={false}>
            <button onClick={() => setContextOpen(!contextOpen)} className="w-full flex items-center justify-between text-sm font-medium text-[var(--text-secondary)] cursor-pointer bg-transparent border-none p-0">
              <span>Context Used</span>
              <ChevronDown size={16} className={`transition-transform duration-200 ${contextOpen ? "rotate-180" : ""}`} />
            </button>
            {contextOpen && (
              <div className="mt-3 text-xs text-[var(--text-tertiary)] space-y-1.5">
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Product</span><span>{products.find(p => p.key === selectedProduct)?.name || selectedProduct}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Template</span><span>{templates.find(t => t.key === selectedTemplate)?.name || selectedTemplate}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Stage</span><span>{conversationStage.replace(/_/g, " ")}</span></div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Panel - Preview */}
        <Card hover={false} className="flex-1 flex flex-col !p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-light)]">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Email Preview {drafts.length > 0 ? `(${previewIndex + 1} of ${drafts.length})` : ""}
            </span>
            {drafts.length > 0 && gmailConnected && (
              <Button onClick={handleSendToGmail} disabled={loading} loading={loading} variant="primary" size="sm">
                <Send size={14} /> Gmail Draft
              </Button>
            )}
          </div>

          {drafts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--text-tertiary)] py-16">
              <div className="w-16 h-16 rounded-full bg-[var(--accent-primary-light)] flex items-center justify-center mb-4">
                <Mail size={28} className="text-[var(--accent-primary)]" />
              </div>
              <p className="text-sm font-medium">No emails generated yet</p>
              <p className="text-xs mt-1">Select prospects and click Generate</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Draft tabs */}
              <div className="flex overflow-x-auto border-b border-[var(--border-light)] shrink-0">
                {drafts.map((item, i) => (
                  <button key={i} onClick={() => setPreviewIndex(i)} className={`px-4 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer bg-transparent border-x-0 border-t-0 ${previewIndex === i ? "border-b-[var(--accent-primary)] text-[var(--accent-primary)]" : "border-b-transparent text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"}`}>
                    {item.prospect.name}
                  </button>
                ))}
              </div>

              {currentDraft && (
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="bg-[var(--bg-input)] rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border-light)]">
                    <div className="px-5 py-3 border-b border-[var(--border-light)] bg-[var(--bg-card)] space-y-1.5">
                      <div className="flex gap-2 items-center text-[13px]">
                        <span className="text-[11px] font-semibold text-[var(--text-tertiary)] w-8">To</span>
                        <span className="text-[var(--text-primary)]">{currentDraft.draft.to}</span>
                      </div>
                      <div className="flex gap-2 items-center text-[13px]">
                        <span className="text-[11px] font-semibold text-[var(--text-tertiary)] w-8">Subj</span>
                        <span className="font-semibold text-[var(--text-primary)]">{currentDraft.draft.subject}</span>
                      </div>
                    </div>
                    <div className="p-5 text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                      {currentDraft.draft.body_text}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div className="text-[11px] text-[var(--text-tertiary)] flex gap-4">
                      <span>Subject: {currentDraft.draft.subject?.length ?? 0} chars</span>
                      <span>Body: {currentDraft.draft.body_text?.length ?? 0} chars</span>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => { handleGenerate(); }} variant="ghost" size="sm"><RefreshCw size={14} /> Regenerate</Button>
                      <Button onClick={() => copyDraft(previewIndex)} variant="secondary" size="sm">
                        <Copy size={14} /> {currentDraft.copied ? "Copied" : "Copy"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
