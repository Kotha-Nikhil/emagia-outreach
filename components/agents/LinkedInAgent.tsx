"use client";

import { useState, useEffect, useRef } from "react";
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
  type LinkedInDMInput,
  type SavedProspect,
  type Product,
  type Template,
} from "@/lib/api/agents";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--bg-secondary)",
  border: "1px solid var(--border-subtle)",
  borderRadius: 8,
  padding: "8px 12px",
  color: "var(--text-primary)",
  fontSize: 13,
  outline: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  fontWeight: 500,
  color: "var(--text-tertiary)",
  marginBottom: 4,
  textTransform: "uppercase" as const,
  letterSpacing: "0.05em",
};

const cardStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  borderRadius: 10,
  border: "1px solid var(--border-subtle)",
  padding: 16,
};

const panelStyle: React.CSSProperties = {
  background: "var(--bg-secondary)",
  borderRadius: 12,
  border: "1px solid var(--border-subtle)",
};

function charCountColor(len: number): string {
  if (len <= 250) return "var(--success)";
  if (len <= 290) return "var(--warning)";
  return "var(--danger)";
}

export default function LinkedInAgent() {
  const [prospects, setProspects] = useState<SavedProspect[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [messages, setMessages] = useState<Array<{ prospect: SavedProspect; message: string; copied: boolean }>>([]);
  const [selectedMessage, setSelectedMessage] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState("receivables_management");
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [customContext, setCustomContext] = useState("");
  const [inputMode, setInputMode] = useState<"list" | "add" | "csv">("list");
  const [conversationStage, setConversationStage] = useState("not_contacted");
  const [filterQuery, setFilterQuery] = useState("");
  const [filterHasLinkedIn, setFilterHasLinkedIn] = useState<"any" | "yes" | "no">("any");
  const copyAllRef = useRef<HTMLButtonElement>(null);
  const toast = useToast();

  const nameRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const industryRef = useRef<HTMLInputElement>(null);
  const linkedinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, prod, tmpl] = await Promise.all([getSavedProspects(), getProducts(), getLinkedInTemplates()]);
      setProspects(p);
      setProducts(prod);
      setTemplates(tmpl);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProspect = async () => {
    const name = nameRef.current?.value?.trim();
    if (!name) return setError("Name is required");
    try {
      const saved = await saveProspect({
        name,
        title: titleRef.current?.value?.trim(),
        company: companyRef.current?.value?.trim(),
        industry: industryRef.current?.value?.trim(),
        linkedin_url: linkedinRef.current?.value?.trim(),
        source: "manual",
      });
      setProspects([saved, ...prospects]);
      setInputMode("list");
      toast({ title: "Prospect added", variant: "success" });
      if (nameRef.current) nameRef.current.value = "";
      if (titleRef.current) titleRef.current.value = "";
      if (companyRef.current) companyRef.current.value = "";
      if (industryRef.current) industryRef.current.value = "";
      if (linkedinRef.current) linkedinRef.current.value = "";
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Add failed", description: e.message, variant: "error" });
    }
  };

  const handleGenerate = async () => {
    const selected = prospects.filter(p => selectedIds.has(p.id));
    if (!selected.length) return setError("Select prospects first");
    setGenerating(true);
    setError(null);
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
      } catch (e: any) {
        msgs.push({ prospect, message: `Error: ${e.message}`, copied: false });
      }
    }

    setMessages(msgs);
    setSelectedMessage(msgs.length ? 0 : null);
    setGenerating(false);
    toast({ title: "Generated", description: `${msgs.length} messages`, variant: "success" });
  };

  const copyMessage = (idx: number) => {
    navigator.clipboard.writeText(messages[idx].message);
    const u = [...messages];
    u[idx].copied = true;
    setMessages(u);
  };

  const copyAllMessages = () => {
    if (!messages.length) return;
    const text = messages
      .map((m, i) => `${i + 1}. ${m.prospect.name}${m.prospect.company ? " @ " + m.prospect.company : ""}\n${m.message}`)
      .join("\n\n---\n\n");
    navigator.clipboard.writeText(text);
    setSuccess("All messages copied");
    setTimeout(() => setSuccess(null), 2000);
  };

  const toggleSelect = (id: number) => {
    const s = new Set(selectedIds);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSelectedIds(s);
  };

  const filteredProspects = prospects.filter(p => {
    const q = filterQuery.toLowerCase();
    const matches = !q || [p.name, p.title, p.company].some(x => x?.toLowerCase().includes(q));
    const ln = !!p.linkedin_url;
    const lnOk = filterHasLinkedIn === "any" ? true : filterHasLinkedIn === "yes" ? ln : !ln;
    return matches && lnOk;
  });

  const currentMsg = selectedMessage !== null ? messages[selectedMessage] : null;
  const currentCharCount = currentMsg?.message.length ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            LinkedIn DM Agent
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: "4px 0 0" }}>
            Generate personalized LinkedIn messages
          </p>
        </div>
        {prospects.length > 0 && (
          <button
            onClick={() => { if (confirm("Delete all prospects?")) deleteAllSavedProspects().then(() => setProspects([])); }}
            style={{ fontSize: 12, color: "var(--danger)", background: "none", border: "none", cursor: "pointer" }}
          >
            Clear all prospects
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div style={{
          padding: "10px 14px", borderRadius: 8,
          background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)",
          color: "var(--danger)", fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          {error}
          <button onClick={() => setError(null)} style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: 14 }}>x</button>
        </div>
      )}
      {success && (
        <div style={{
          padding: "10px 14px", borderRadius: 8,
          background: "rgba(16, 185, 129, 0.08)", border: "1px solid rgba(16, 185, 129, 0.2)",
          color: "var(--success)", fontSize: 13,
        }}>
          {success}
        </div>
      )}

      {/* Split Layout */}
      <div style={{ display: "flex", gap: 20, minHeight: 0 }}>
        {/* Left Panel - 40% */}
        <div style={{ width: "40%", flexShrink: 0, display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", maxHeight: "calc(100vh - 180px)" }}>
          {/* Prospects */}
          <div style={cardStyle}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
                Prospects ({prospects.length})
              </span>
              <div style={{ display: "flex", gap: 4 }}>
                {(["list", "add", "csv"] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setInputMode(m)}
                    style={{
                      padding: "4px 10px", fontSize: 11, borderRadius: 6, cursor: "pointer",
                      border: inputMode === m ? "none" : "1px solid var(--border-subtle)",
                      background: inputMode === m ? "var(--gradient-accent)" : "var(--bg-secondary)",
                      color: inputMode === m ? "#fff" : "var(--text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    {m === "list" ? "List" : m === "add" ? "Add" : "CSV"}
                  </button>
                ))}
              </div>
            </div>

            {inputMode === "list" && (
              <>
                {prospects.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-tertiary)", fontSize: 13 }}>
                    No prospects yet. Add manually or upload CSV.
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 11, color: "var(--text-tertiary)", marginBottom: 8 }}>
                      <span>{selectedIds.size} selected</span>
                      <button
                        onClick={() => setSelectedIds(new Set(prospects.map(p => p.id)))}
                        style={{ background: "none", border: "none", color: "var(--accent-primary)", cursor: "pointer", fontSize: 11 }}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setSelectedIds(new Set())}
                        style={{ background: "none", border: "none", color: "var(--text-tertiary)", cursor: "pointer", fontSize: 11 }}
                      >
                        None
                      </button>
                      <input
                        value={filterQuery}
                        onChange={(e) => setFilterQuery(e.target.value)}
                        placeholder="Filter..."
                        style={{ ...inputStyle, marginLeft: "auto", width: 120, padding: "4px 8px", fontSize: 11 }}
                      />
                      <select
                        value={filterHasLinkedIn}
                        onChange={(e) => setFilterHasLinkedIn(e.target.value as any)}
                        style={{ ...inputStyle, width: "auto", padding: "4px 8px", fontSize: 11 }}
                      >
                        <option value="any">Any LinkedIn</option>
                        <option value="yes">Has LinkedIn</option>
                        <option value="no">No LinkedIn</option>
                      </select>
                    </div>
                    <div style={{ border: "1px solid var(--border-subtle)", borderRadius: 8, maxHeight: 200, overflowY: "auto" }}>
                      {filteredProspects.map(p => (
                        <div
                          key={p.id}
                          onClick={() => toggleSelect(p.id)}
                          style={{
                            display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                            borderBottom: "1px solid var(--border-subtle)", cursor: "pointer",
                            background: selectedIds.has(p.id) ? "var(--accent-subtle)" : "transparent",
                            transition: "background 150ms",
                          }}
                        >
                          <input type="checkbox" checked={selectedIds.has(p.id)} readOnly style={{ accentColor: "var(--accent-primary)" }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                            <div style={{ fontSize: 11, color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {[p.title, p.company].filter(Boolean).join(" @ ")}
                            </div>
                          </div>
                          {p.linkedin_url && <span style={{ fontSize: 11, color: "var(--accent-primary)" }}>LI</span>}
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteSavedProspect(p.id).then(() => setProspects(prospects.filter(x => x.id !== p.id))); }}
                            style={{ fontSize: 11, color: "var(--danger)", background: "none", border: "none", cursor: "pointer" }}
                          >
                            x
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {inputMode === "add" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={labelStyle}>Name *</label>
                    <input ref={nameRef} placeholder="John Smith" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Title</label>
                    <input ref={titleRef} placeholder="CFO" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company</label>
                    <input ref={companyRef} placeholder="Acme Corp" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Industry</label>
                    <input ref={industryRef} placeholder="Manufacturing" style={inputStyle} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>LinkedIn URL</label>
                  <input ref={linkedinRef} placeholder="https://linkedin.com/in/..." style={inputStyle} />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button onClick={handleAddProspect} variant="primary" size="sm">Save Prospect</Button>
                  <Button onClick={() => setInputMode("list")} variant="secondary" size="sm">Cancel</Button>
                </div>
              </div>
            )}

            {inputMode === "csv" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <input
                  type="file"
                  accept=".csv"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const r = await uploadCSV(f);
                      if (r.prospects?.length) {
                        await saveProspectsBulk(r.prospects.map(p => ({ ...p, source: "csv" })));
                        setProspects(await getSavedProspects());
                        setSuccess(`Imported ${r.prospects.length} prospects`);
                        setInputMode("list");
                      }
                    } catch (err: any) {
                      setError(err.message);
                    }
                  }}
                  style={{ fontSize: 13, color: "var(--text-secondary)" }}
                />
                <button
                  onClick={async () => {
                    const c = await getCSVTemplate();
                    const b = new Blob([c], { type: "text/csv" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(b);
                    a.download = "prospects-template.csv";
                    a.click();
                  }}
                  style={{ fontSize: 12, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
                >
                  Download CSV Template
                </button>
              </div>
            )}
          </div>

          {/* Settings */}
          <div style={cardStyle}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", display: "block", marginBottom: 12 }}>
              Message Settings
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div>
                <label style={labelStyle}>Product to Pitch</label>
                <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} style={inputStyle}>
                  {products.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Message Template</label>
                <select value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)} style={inputStyle}>
                  {templates.map(t => <option key={t.key} value={t.key}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Conversation Stage</label>
                <select value={conversationStage} onChange={e => setConversationStage(e.target.value)} style={inputStyle}>
                  <option value="not_contacted">Not contacted</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="reconnect">Reconnection</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Custom Context (optional)</label>
                <textarea
                  value={customContext}
                  onChange={e => setCustomContext(e.target.value)}
                  rows={3}
                  placeholder="Add specific talking points, pain points to mention..."
                  style={{ ...inputStyle, resize: "none" }}
                />
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <Button
                onClick={handleGenerate}
                disabled={generating || selectedIds.size === 0}
                loading={generating}
                variant="primary"
                size="lg"
                style={{ width: "100%" }}
              >
                {generating ? "Generating..." : `Generate ${selectedIds.size} Message${selectedIds.size !== 1 ? "s" : ""}`}
              </Button>
            </div>
          </div>
        </div>

        {/* Right Panel - 60% */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", ...panelStyle, overflow: "hidden" }}>
          {/* Preview Header */}
          <div style={{
            padding: "12px 18px", borderBottom: "1px solid var(--border-subtle)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "var(--bg-tertiary)",
          }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
              Message Preview {messages.length > 0 ? `(${messages.length})` : ""}
            </span>
            {messages.length > 0 && (
              <Button onClick={copyAllMessages} variant="secondary" size="sm" ref={copyAllRef}>
                Copy All
              </Button>
            )}
          </div>

          {messages.length === 0 ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-tertiary)" }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>&#128172;</div>
              <p style={{ fontSize: 14, fontWeight: 500, margin: 0 }}>No messages generated yet</p>
              <p style={{ fontSize: 12, margin: "4px 0 0" }}>Select prospects and click Generate</p>
            </div>
          ) : (
            <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
              {/* Message List */}
              <div style={{ width: 200, flexShrink: 0, borderRight: "1px solid var(--border-subtle)", overflowY: "auto" }}>
                {messages.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => setSelectedMessage(i)}
                    style={{
                      padding: "10px 12px", cursor: "pointer",
                      borderBottom: "1px solid var(--border-subtle)",
                      background: selectedMessage === i ? "var(--accent-subtle)" : "transparent",
                      transition: "background 150ms",
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.prospect.name}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2 }}>
                      {item.prospect.company || ""}
                    </div>
                    <div style={{ fontSize: 10, marginTop: 4, color: charCountColor(item.message.length) }}>
                      {item.message.length} chars
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Preview */}
              <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
                {currentMsg ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {/* Prospect Info */}
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                      <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{currentMsg.prospect.name}</span>
                      {currentMsg.prospect.company && <span> @ {currentMsg.prospect.company}</span>}
                      {currentMsg.prospect.title && <span style={{ marginLeft: 8, color: "var(--text-tertiary)" }}>{currentMsg.prospect.title}</span>}
                    </div>

                    {/* LinkedIn Message Bubble */}
                    <div style={{
                      background: "var(--bg-elevated)",
                      borderRadius: "4px 16px 16px 16px",
                      border: "1px solid var(--border-default)",
                      padding: "16px 18px",
                      fontSize: 13,
                      lineHeight: 1.7,
                      color: "var(--text-secondary)",
                      whiteSpace: "pre-wrap",
                      position: "relative",
                    }}>
                      {currentMsg.message}
                    </div>

                    {/* Character Count Indicator */}
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "var(--bg-tertiary)", overflow: "hidden" }}>
                        <div style={{
                          width: `${Math.min(100, (currentCharCount / 300) * 100)}%`,
                          height: "100%",
                          borderRadius: 2,
                          background: charCountColor(currentCharCount),
                          transition: "width 300ms, background 300ms",
                        }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: charCountColor(currentCharCount), whiteSpace: "nowrap" }}>
                        {currentCharCount} / 300
                      </span>
                    </div>
                    {currentCharCount > 290 && (
                      <div style={{ fontSize: 11, color: "var(--warning)", marginTop: -8 }}>
                        {currentCharCount > 300 ? "Exceeds LinkedIn's character limit" : "Approaching LinkedIn's character limit"}
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: "flex", gap: 8 }}>
                      <Button
                        onClick={() => copyMessage(selectedMessage!)}
                        variant="secondary"
                        size="sm"
                      >
                        {currentMsg.copied ? "Copied" : "Copy Message"}
                      </Button>
                      <Button onClick={copyAllMessages} variant="ghost" size="sm">
                        Copy All
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: "var(--text-tertiary)", fontSize: 13 }}>Select a message to preview.</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
