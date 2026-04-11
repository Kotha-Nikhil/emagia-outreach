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
  DEMO_AGENT_LINKEDIN_TEMPLATES_FALLBACK,
  DEMO_AGENT_PRODUCTS_FALLBACK,
  coerceAgentLinkedInTemplateKey,
  coerceAgentProductKey,
} from "@/lib/demo/agent-catalog-fallback";
import {
  DEMO_PROSPECT_BULK_COUNT,
  getDemoProspectBulkRows,
  isClientOnlyDemoProspectId,
  mergeLocalDemoProspects,
} from "@/lib/demo/workspace-samples";
import {
  generateLinkedInDM,
  uploadCSV,
  getCSVTemplate,
  getSavedProspects,
  saveProspect,
  saveProspectsBulk,
  deleteSavedProspect,
  deleteAllSavedProspects,
  getProducts,
  getLinkedInTemplates,
  type SavedProspect,
  type Product,
  type Template,
} from "@/lib/api/agents";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { ProspectList } from "./shared/ProspectList";
import { CSVUpload } from "./shared/CSVUpload";
import { Copy, MessageSquare, Trash2 } from "lucide-react";
import clsx from "clsx";

function charCountColor(len: number): string {
  if (len <= 250) return "var(--success)";
  if (len <= 290) return "var(--warning)";
  return "var(--danger)";
}

export default function LinkedInAgent() {
  const [prospects, setProspects] = useState<SavedProspect[]>([]);
  const prospectsRef = useRef<SavedProspect[]>([]);
  prospectsRef.current = prospects;
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [messages, setMessages] = useState<Array<{ prospect: SavedProspect; message: string; copied: boolean }>>([]);
  const [selectedMessage, setSelectedMessage] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState("receivables_management");
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [customContext, setCustomContext] = useState("");
  const [inputMode, setInputMode] = useState<"list" | "add" | "csv">("list");
  const [conversationStage, setConversationStage] = useState("not_contacted");
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [agentsApiUnreachableBanner, setAgentsApiUnreachableBanner] = useState(false);
  const toast = useToast();

  const nameRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const industryRef = useRef<HTMLInputElement>(null);
  const linkedinRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([getSavedProspects(), getProducts(), getLinkedInTemplates()]);
      const [pRes, prodRes, tmplRes] = settled;

      if (pRes.status === "fulfilled") setProspects(pRes.value);
      else setProspects([]);

      let nextProducts = prodRes.status === "fulfilled" ? prodRes.value : [];
      let nextTemplates = tmplRes.status === "fulfilled" ? tmplRes.value : [];
      if (isAppDemoEnabled()) {
        if (nextProducts.length === 0) nextProducts = DEMO_AGENT_PRODUCTS_FALLBACK;
        if (nextTemplates.length === 0) nextTemplates = DEMO_AGENT_LINKEDIN_TEMPLATES_FALLBACK;
      }
      setProducts(nextProducts);
      setTemplates(nextTemplates);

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
          description: "Start the Python agents server (e.g. npm run agents:dev or uvicorn on port 8000).",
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
    setSelectedTemplate((k) => coerceAgentLinkedInTemplateKey(k, templates));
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
          toast({ title: "Sample prospects already in list", variant: "info" });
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
    if (!name) { toast({ title: "Name is required", variant: "error" }); return; }
    try {
      const saved = await saveProspect({
        name, title: titleRef.current?.value?.trim(), company: companyRef.current?.value?.trim(),
        industry: industryRef.current?.value?.trim(), linkedin_url: linkedinRef.current?.value?.trim(), source: "manual",
      });
      setProspects([saved, ...prospects]);
      setInputMode("list");
      toast({ title: "Prospect added", variant: "success" });
    } catch (e: unknown) {
      toast({ title: "Add failed", description: e instanceof Error ? e.message : "Unknown error", variant: "error" });
    }
  };

  const handleGenerate = async () => {
    const selected = prospects.filter(p => selectedIds.has(p.id));
    if (!selected.length) { toast({ title: "Select prospects first", variant: "warning" }); return; }
    setGenerating(true);
    const msgs: typeof messages = [];
    for (const prospect of selected) {
      try {
        const output = await generateLinkedInDM({
          prospect_profile: { name: prospect.name, title: prospect.title, company: prospect.company, industry: prospect.industry },
          conversation_stage: conversationStage,
          offer_context: { product_name: products.find(p => p.key === selectedProduct)?.name || "Our Product", value_propositions: ["Reduce DSO by 30%"] },
          product_key: selectedProduct,
          template_key: selectedTemplate,
          custom_message: customContext || undefined,
        });
        msgs.push({ prospect, message: output.message_text, copied: false });
      } catch (e: unknown) {
        msgs.push({ prospect, message: `Error: ${e instanceof Error ? e.message : "Unknown error"}`, copied: false });
      }
    }
    setMessages(msgs);
    setSelectedMessage(msgs.length ? 0 : null);
    setGenerating(false);
    toast({ title: "Generated", description: `${msgs.length} messages`, variant: "success" });
  };

  const copyMessage = (idx: number) => {
    navigator.clipboard.writeText(messages[idx].message);
    const u = [...messages]; u[idx].copied = true; setMessages(u);
  };

  const copyAllMessages = () => {
    if (!messages.length) return;
    const text = messages.map((m, i) => `${i + 1}. ${m.prospect.name}${m.prospect.company ? " @ " + m.prospect.company : ""}\n${m.message}`).join("\n\n---\n\n");
    navigator.clipboard.writeText(text);
    toast({ title: "All messages copied", variant: "success" });
  };

  const toggleSelect = (id: number) => {
    const s = new Set(selectedIds);
    if (s.has(id)) s.delete(id); else s.add(id);
    setSelectedIds(s);
  };

  const currentMsg = selectedMessage !== null ? messages[selectedMessage] : null;
  const currentCharCount = currentMsg?.message.length ?? 0;

  if (loading && !prospects.length) {
    return (
      <div className="page-enter flex flex-col gap-6">
        <Skeleton height={32} width={240} />
        <div className="flex gap-5">
          <div className="w-[45%] flex flex-col gap-4"><Skeleton height={200} className="rounded-[var(--radius-lg)]" /><Skeleton height={300} className="rounded-[var(--radius-lg)]" /></div>
          <Skeleton className="flex-1 rounded-[var(--radius-lg)]" height={500} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter flex flex-col gap-5">
      <Modal open={showClearConfirm} onClose={() => setShowClearConfirm(false)} title="Clear All Prospects" size="sm" footer={
        <>
          <Button onClick={() => setShowClearConfirm(false)} variant="secondary">Cancel</Button>
          <Button
            onClick={() => {
              setShowClearConfirm(false);
              void deleteAllSavedProspects()
                .catch(() => {})
                .finally(() => setProspects([]));
            }}
            variant="danger"
          >
            <Trash2 size={14} /> Delete All
          </Button>
        </>
      }>
        <p className="text-sm text-[var(--text-secondary)]">Are you sure you want to delete all prospects? This action cannot be undone.</p>
      </Modal>

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-col gap-2 min-w-0 max-w-xl">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">LinkedIn DM Agent</h1>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">Generate personalized LinkedIn messages</p>
          </div>
          <DemoWorkspaceHint />
        </div>
        {prospects.length > 0 && (
          <Button onClick={() => setShowClearConfirm(true)} variant="ghost" size="sm" className="text-[var(--danger)]">
            <Trash2 size={14} /> Clear all
          </Button>
        )}
      </div>

      {agentsApiUnreachableBanner && (
        <Card hover={false} className="!p-4 bg-[var(--bg-input)] border-[var(--border-light)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-sm text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">Backend optional in demo.</span> The Python agents
              service is not running — sample prospects and the rest of this page still work. For saved prospects on the
              server and AI message generation, run{" "}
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
                <Tabs tabs={[{ value: "list", label: "List" }, { value: "add", label: "Add" }, { value: "csv", label: "CSV" }]} value={inputMode} onChange={(v) => setInputMode(v as "list" | "add" | "csv")} variant="segment" />
              </div>
            </div>
            {inputMode === "list" && prospects.length > 0 && (
              <ProspectList
                prospects={prospects}
                selectedIds={selectedIds}
                onToggle={toggleSelect}
                onSelectAll={() => setSelectedIds(new Set(prospects.map(p => p.id)))}
                onSelectNone={() => setSelectedIds(new Set())}
                onDelete={(id) => {
                  if (isClientOnlyDemoProspectId(id)) {
                    setProspects((prev) => prev.filter((x) => x.id !== id));
                    return;
                  }
                  void deleteSavedProspect(id)
                    .then(() => setProspects((prev) => prev.filter((x) => x.id !== id)))
                    .catch((err: unknown) =>
                      toast({
                        title: "Delete failed",
                        description: err instanceof Error ? err.message : "Unknown error",
                        variant: "error",
                      }),
                    );
                }}
                filterField="linkedin"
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
                  <Input ref={titleRef} label="Title" placeholder="CFO" />
                  <Input ref={companyRef} label="Company" placeholder="Acme Corp" />
                  <Input ref={industryRef} label="Industry" placeholder="Manufacturing" />
                </div>
                <Input ref={linkedinRef} label="LinkedIn URL" placeholder="https://linkedin.com/in/..." />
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
                    toast({ title: `Imported ${r.prospects.length}`, variant: "success" });
                    setInputMode("list");
                  }
                }}
                onDownloadTemplate={async () => {
                  const c = await getCSVTemplate();
                  const b = new Blob([c], { type: "text/csv" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(b);
                  a.download = "prospects-template.csv";
                  a.click();
                }}
              />
            )}
          </Card>

          <Card hover={false}>
            <span className="text-sm font-semibold text-[var(--text-primary)] block mb-3">Message Settings</span>
            <div className="flex flex-col gap-3">
              <Select label="Product" options={products.map(p => ({ value: p.key, label: p.name }))} value={selectedProduct} onChange={setSelectedProduct} />
              <Select label="Template" options={templates.map(t => ({ value: t.key, label: t.name }))} value={selectedTemplate} onChange={setSelectedTemplate} />
              <Select label="Stage" options={[{ value: "not_contacted", label: "Not contacted" }, { value: "follow_up", label: "Follow-up" }, { value: "reconnect", label: "Reconnection" }]} value={conversationStage} onChange={setConversationStage} />
              <div>
                <label className="text-xs font-medium text-[var(--text-primary)] block mb-1">Custom Context</label>
                <textarea value={customContext} onChange={e => setCustomContext(e.target.value)} rows={3} placeholder="Talking points, pain points..." className="w-full bg-[var(--bg-input)] border border-transparent rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--text-primary)] resize-none focus:outline-none focus:border-[var(--border-input-focus)] focus:ring-3 focus:ring-[var(--accent-primary-subtle)]" />
              </div>
            </div>
            <Button onClick={handleGenerate} disabled={generating || selectedIds.size === 0} loading={generating} variant="primary" className="w-full h-12 mt-4">
              {generating ? "Generating..." : `Generate ${selectedIds.size} Message${selectedIds.size !== 1 ? "s" : ""}`}
            </Button>
          </Card>
        </div>

        {/* Right Panel */}
        <Card hover={false} className="flex-1 flex flex-col !p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-light)]">
            <span className="text-sm font-semibold text-[var(--text-primary)]">Message Preview {messages.length > 0 ? `(${messages.length})` : ""}</span>
            {messages.length > 0 && <Button onClick={copyAllMessages} variant="secondary" size="sm"><Copy size={14} /> Copy All</Button>}
          </div>

          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[var(--text-tertiary)] py-16">
              <div className="w-16 h-16 rounded-full bg-[var(--card-green-light)] flex items-center justify-center mb-4">
                <MessageSquare size={28} className="text-[var(--card-green)]" />
              </div>
              <p className="text-sm font-medium">No messages generated yet</p>
              <p className="text-xs mt-1">Select prospects and click Generate</p>
            </div>
          ) : (
            <div className="flex-1 flex overflow-hidden">
              <div className="w-48 shrink-0 border-r border-[var(--border-light)] overflow-y-auto">
                {messages.map((item, i) => (
                  <div key={i} onClick={() => setSelectedMessage(i)} className={clsx("px-3 py-2.5 cursor-pointer border-b border-[var(--border-light)] transition-colors", selectedMessage === i ? "bg-[var(--accent-primary-subtle)]" : "hover:bg-[var(--bg-input)]")}>
                    <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{item.prospect.name}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate mt-0.5">{item.prospect.company || ""}</div>
                    <div className="text-[10px] mt-1 font-semibold" style={{ color: charCountColor(item.message.length) }}>{item.message.length} chars</div>
                  </div>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {currentMsg ? (
                  <div className="flex flex-col gap-4">
                    <div className="text-[13px] text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">{currentMsg.prospect.name}</span>
                      {currentMsg.prospect.company && <span> @ {currentMsg.prospect.company}</span>}
                      {currentMsg.prospect.title && <span className="ml-2 text-[var(--text-tertiary)]">{currentMsg.prospect.title}</span>}
                    </div>
                    <div className="bg-[var(--bg-input)] rounded-tl-sm rounded-tr-[var(--radius-lg)] rounded-br-[var(--radius-lg)] rounded-bl-[var(--radius-lg)] border border-[var(--border-light)] px-5 py-4 text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                      {currentMsg.message}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1 rounded-full bg-[var(--bg-input)] overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, (currentCharCount / 300) * 100)}%`, background: charCountColor(currentCharCount) }} />
                      </div>
                      <span className="text-xs font-semibold whitespace-nowrap" style={{ color: charCountColor(currentCharCount) }}>{currentCharCount} / 300</span>
                    </div>
                    {currentCharCount > 290 && <p className="text-[11px] text-[var(--warning)] -mt-2">{currentCharCount > 300 ? "Exceeds LinkedIn's limit" : "Approaching limit"}</p>}
                    <div className="flex gap-2">
                      <Button onClick={() => copyMessage(selectedMessage!)} variant="secondary" size="sm"><Copy size={14} /> {currentMsg.copied ? "Copied" : "Copy"}</Button>
                      <Button onClick={copyAllMessages} variant="ghost" size="sm">Copy All</Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[var(--text-tertiary)] text-[13px]">Select a message to preview.</div>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
