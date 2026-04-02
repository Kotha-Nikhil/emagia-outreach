"use client";

import { useState, useEffect, useRef } from "react";
import {
  generateEmail,
  uploadCSV,
  getSavedProspects,
  saveProspect,
  saveProspectsBulk,
  deleteSavedProspect,
  getProducts,
  getEmailTemplates,
  getGmailStatus,
  getGmailAuthUrl,
  createGmailDrafts,
  disconnectGmail,
  type EmailConversationInput,
  type EmailDraft,
  type SavedProspect,
  type Product,
  type Template,
} from "@/lib/api/agents";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

const panelStyle: React.CSSProperties = {
  background: "var(--bg-secondary)",
  borderRadius: 12,
  border: "1px solid var(--border-subtle)",
};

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

export default function EmailAgent() {
  const [prospects, setProspects] = useState<SavedProspect[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState<Array<{ prospect: SavedProspect; draft: EmailDraft; copied: boolean }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState("receivables_management");
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [customContext, setCustomContext] = useState("");
  const [inputMode, setInputMode] = useState<"list" | "add" | "csv">("list");
  const [previewIndex, setPreviewIndex] = useState<number>(0);
  const [conversationStage, setConversationStage] = useState("not_contacted");
  const [filterHasEmail, setFilterHasEmail] = useState<"any" | "yes" | "no">("any");
  const [filterQuery, setFilterQuery] = useState("");
  const [replyMode, setReplyMode] = useState(false);
  const [threadSummary, setThreadSummary] = useState("");
  const [optOutNote, setOptOutNote] = useState("");
  const [validateBeforeSend, setValidateBeforeSend] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const toast = useToast();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, prod, tmpl, gmail] = await Promise.all([
        getSavedProspects(),
        getProducts(),
        getEmailTemplates(),
        getGmailStatus(),
      ]);
      setProspects(p);
      setProducts(prod);
      setTemplates(tmpl);
      setGmailConnected(gmail.connected);
      setGmailEmail(gmail.email || null);
      toast({ title: "Data loaded", variant: "success" });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProspect = async () => {
    const name = nameRef.current?.value?.trim();
    const email = emailRef.current?.value?.trim();
    if (!name || !email) return setError("Name and email are required");
    try {
      const saved = await saveProspect({
        name,
        email,
        company: companyRef.current?.value?.trim(),
        title: titleRef.current?.value?.trim(),
        source: "manual",
      });
      setProspects([saved, ...prospects]);
      setInputMode("list");
      toast({ title: "Prospect added", variant: "success" });
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Add failed", description: e.message, variant: "error" });
    }
  };

  const handleGenerate = async () => {
    const selected = prospects.filter(p => selectedIds.has(p.id) && p.email);
    if (!selected.length) return setError("Select prospects with email addresses");
    setGenerating(true);
    setError(null);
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
        newDrafts.push({
          prospect,
          draft: { to: prospect.email || "", subject: output.subject_line, body_text: output.body_text, body_html: output.body_html },
          copied: false,
        });
      } catch (e: any) {
        newDrafts.push({
          prospect,
          draft: { to: prospect.email || "", subject: "Error", body_text: e.message },
          copied: false,
        });
      }
    }

    setDrafts(newDrafts);
    setPreviewIndex(0);
    setGenerating(false);
    toast({ title: "Generated", description: `${newDrafts.length} emails`, variant: "success" });
  };

  const handleSendToGmail = async () => {
    if (!gmailConnected) return setError("Connect Gmail first");
    setLoading(true);
    try {
      const result = await createGmailDrafts(drafts.map(d => d.draft).filter(d => d.to));
      toast({ title: "Gmail drafts created", description: `${result.created} drafts`, variant: "success" });
    } catch (e: any) {
      setError(e.message);
      toast({ title: "Gmail error", description: e.message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const copyDraft = (idx: number) => {
    const d = drafts[idx].draft;
    navigator.clipboard.writeText(`Subject: ${d.subject}\n\n${d.body_text}`);
    const u = [...drafts];
    u[idx].copied = true;
    setDrafts(u);
  };

  const copySubject = (idx: number) => {
    const d = drafts[idx].draft;
    navigator.clipboard.writeText(d.subject || "");
  };

  const toggleSelect = (id: number) => {
    const s = new Set(selectedIds);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSelectedIds(s);
  };

  const filteredProspects = prospects.filter(p => {
    const q = filterQuery.toLowerCase();
    const matches = !q || [p.name, p.company, p.title, p.email].some(x => x?.toLowerCase().includes(q));
    const has = !!p.email;
    const ok = filterHasEmail === "any" ? true : filterHasEmail === "yes" ? has : !has;
    return matches && ok;
  });

  const currentDraft = drafts[previewIndex] || null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header Row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            Email Campaign Agent
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: "4px 0 0" }}>
            Generate and send professional B2B emails
          </p>
        </div>
        {gmailConnected ? (
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "6px 14px", borderRadius: 8,
            background: "rgba(16, 185, 129, 0.08)", border: "1px solid rgba(16, 185, 129, 0.2)",
          }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--success)" }} />
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--success)" }}>{gmailEmail}</span>
            <button
              onClick={() => disconnectGmail().then(() => { setGmailConnected(false); setGmailEmail(null); })}
              style={{ fontSize: 11, color: "var(--danger)", background: "none", border: "none", cursor: "pointer" }}
            >
              Disconnect
            </button>
          </div>
        ) : (
          <Button
            onClick={async () => { const { auth_url } = await getGmailAuthUrl(); window.location.href = auth_url; }}
            variant="primary"
            size="sm"
          >
            Connect Gmail
          </Button>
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

            {inputMode === "list" && prospects.length > 0 && (
              <>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 11, color: "var(--text-tertiary)", marginBottom: 8 }}>
                  <span>{selectedIds.size} selected</span>
                  <button
                    onClick={() => setSelectedIds(new Set(prospects.filter(p => p.email).map(p => p.id)))}
                    style={{ background: "none", border: "none", color: "var(--accent-primary)", cursor: "pointer", fontSize: 11 }}
                  >
                    All with email
                  </button>
                  <input
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder="Filter..."
                    style={{ ...inputStyle, marginLeft: "auto", width: 120, padding: "4px 8px", fontSize: 11 }}
                  />
                  <select
                    value={filterHasEmail}
                    onChange={(e) => setFilterHasEmail(e.target.value as any)}
                    style={{ ...inputStyle, width: "auto", padding: "4px 8px", fontSize: 11 }}
                  >
                    <option value="any">Any email</option>
                    <option value="yes">Has email</option>
                    <option value="no">No email</option>
                  </select>
                </div>
                <div style={{ border: "1px solid var(--border-subtle)", borderRadius: 8, maxHeight: 180, overflowY: "auto" }}>
                  {filteredProspects.map(p => (
                    <div
                      key={p.id}
                      onClick={() => p.email && toggleSelect(p.id)}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                        borderBottom: "1px solid var(--border-subtle)", cursor: p.email ? "pointer" : "default",
                        background: selectedIds.has(p.id) ? "var(--accent-subtle)" : "transparent",
                        opacity: p.email ? 1 : 0.5,
                        transition: "background 150ms",
                      }}
                    >
                      <input type="checkbox" checked={selectedIds.has(p.id)} disabled={!p.email} readOnly style={{ accentColor: "var(--accent-primary)" }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.email || "No email"}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {inputMode === "list" && prospects.length === 0 && (
              <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-tertiary)", fontSize: 13 }}>
                No prospects yet. Add manually or upload CSV.
              </div>
            )}

            {inputMode === "add" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={labelStyle}>Name *</label>
                    <input ref={nameRef} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Email *</label>
                    <input ref={emailRef} type="email" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company</label>
                    <input ref={companyRef} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Title</label>
                    <input ref={titleRef} style={inputStyle} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button onClick={handleAddProspect} variant="primary" size="sm">Save</Button>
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
                        setSuccess(`Imported ${r.prospects.length}`);
                        setInputMode("list");
                      }
                    } catch (err: any) {
                      setError(err.message);
                    }
                  }}
                  style={{ fontSize: 13, color: "var(--text-secondary)" }}
                />
                <p style={{ fontSize: 11, color: "var(--text-tertiary)", margin: 0 }}>CSV must include: name, email columns</p>
              </div>
            )}
          </div>

          {/* Settings */}
          <div style={cardStyle}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", display: "block", marginBottom: 12 }}>
              Email Settings
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={labelStyle}>Product</label>
                <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} style={inputStyle}>
                  {products.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Template</label>
                <select value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)} style={inputStyle}>
                  {templates.map(t => <option key={t.key} value={t.key}>{t.name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <label style={labelStyle}>Conversation Stage</label>
              <select value={conversationStage} onChange={e => setConversationStage(e.target.value)} style={inputStyle}>
                <option value="not_contacted">Not contacted</option>
                <option value="follow_up">Follow-up</option>
                <option value="reengage">Re-engage</option>
              </select>
            </div>

            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-secondary)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={replyMode}
                  onChange={(e) => setReplyMode(e.target.checked)}
                  style={{ accentColor: "var(--accent-primary)" }}
                />
                Reply mode
              </label>
            </div>

            {replyMode && (
              <div style={{ marginTop: 8 }}>
                <label style={labelStyle}>Last thread summary</label>
                <textarea
                  value={threadSummary}
                  onChange={e => setThreadSummary(e.target.value)}
                  rows={3}
                  placeholder="Paste the customer's reply or summarize the latest thread..."
                  style={{ ...inputStyle, resize: "none" }}
                />
              </div>
            )}

            <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={validateBeforeSend}
                  onChange={(e) => setValidateBeforeSend(e.target.checked)}
                  style={{ accentColor: "var(--accent-primary)" }}
                />
                Validate before send
              </label>
              <div>
                <label style={labelStyle}>Opt-out note</label>
                <textarea
                  value={optOutNote}
                  onChange={(e) => setOptOutNote(e.target.value)}
                  rows={2}
                  placeholder={'e.g., "If you prefer not to hear from me..."'}
                  style={{ ...inputStyle, resize: "none" }}
                />
              </div>
            </div>

            <div style={{ marginTop: 10 }}>
              <label style={labelStyle}>Custom Context</label>
              <textarea
                value={customContext}
                onChange={e => setCustomContext(e.target.value)}
                rows={2}
                placeholder="Specific talking points..."
                style={{ ...inputStyle, resize: "none" }}
              />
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
                {generating ? "Generating..." : `Generate ${selectedIds.size} Email${selectedIds.size !== 1 ? "s" : ""}`}
              </Button>
            </div>
          </div>

          {/* Context Used (collapsible) */}
          <div style={cardStyle}>
            <button
              onClick={() => setContextOpen(!contextOpen)}
              style={{
                background: "none", border: "none", cursor: "pointer", width: "100%",
                display: "flex", alignItems: "center", justifyContent: "space-between",
                color: "var(--text-secondary)", fontSize: 13, fontWeight: 500, padding: 0,
              }}
            >
              <span>Context Used</span>
              <span style={{ fontSize: 11, transform: contextOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 200ms" }}>
                &#9660;
              </span>
            </button>
            {contextOpen && (
              <div style={{ marginTop: 10, fontSize: 12, color: "var(--text-tertiary)", lineHeight: 1.6 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--text-secondary)" }}>Product</span>
                    <span>{products.find(p => p.key === selectedProduct)?.name || selectedProduct}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--text-secondary)" }}>Template</span>
                    <span>{templates.find(t => t.key === selectedTemplate)?.name || selectedTemplate}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--text-secondary)" }}>Stage</span>
                    <span>{conversationStage.replace(/_/g, " ")}</span>
                  </div>
                  {replyMode && threadSummary && (
                    <div>
                      <span style={{ color: "var(--text-secondary)" }}>Thread Summary</span>
                      <p style={{ margin: "4px 0 0", fontSize: 11, fontStyle: "italic", color: "var(--text-tertiary)" }}>
                        {threadSummary.length > 120 ? threadSummary.slice(0, 120) + "..." : threadSummary}
                      </p>
                    </div>
                  )}
                  {customContext && (
                    <div>
                      <span style={{ color: "var(--text-secondary)" }}>Custom Context</span>
                      <p style={{ margin: "4px 0 0", fontSize: 11, fontStyle: "italic", color: "var(--text-tertiary)" }}>
                        {customContext.length > 120 ? customContext.slice(0, 120) + "..." : customContext}
                      </p>
                    </div>
                  )}
                  {drafts.length > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--text-secondary)" }}>Prospects Used</span>
                      <span>{drafts.length}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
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
              Email Preview {drafts.length > 0 ? `(${previewIndex + 1} of ${drafts.length})` : ""}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              {drafts.length > 0 && gmailConnected && (
                <Button onClick={handleSendToGmail} disabled={loading} loading={loading} variant="primary" size="sm">
                  Send to Gmail Draft
                </Button>
              )}
            </div>
          </div>

          {drafts.length === 0 ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-tertiary)" }}>
              <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>&#9993;</div>
              <p style={{ fontSize: 14, fontWeight: 500, margin: 0 }}>No emails generated yet</p>
              <p style={{ fontSize: 12, margin: "4px 0 0" }}>Select prospects and click Generate</p>
            </div>
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {/* Draft Tabs */}
              <div style={{ display: "flex", overflowX: "auto", borderBottom: "1px solid var(--border-subtle)", flexShrink: 0 }}>
                {drafts.map((item, i) => (
                  <button
                    key={i}
                    onClick={() => setPreviewIndex(i)}
                    style={{
                      padding: "8px 14px", fontSize: 12, fontWeight: 500, cursor: "pointer",
                      border: "none", borderBottom: previewIndex === i ? "2px solid var(--accent-primary)" : "2px solid transparent",
                      background: previewIndex === i ? "var(--bg-tertiary)" : "transparent",
                      color: previewIndex === i ? "var(--text-primary)" : "var(--text-tertiary)",
                      whiteSpace: "nowrap",
                      transition: "all 150ms",
                    }}
                  >
                    {item.prospect.name}
                  </button>
                ))}
              </div>

              {/* Email Content */}
              {currentDraft && (
                <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
                  {/* Email Envelope */}
                  <div style={{
                    background: "var(--bg-tertiary)", borderRadius: 10, border: "1px solid var(--border-subtle)",
                    overflow: "hidden",
                  }}>
                    {/* To / Subject Header */}
                    <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border-subtle)", background: "var(--bg-elevated)" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", width: 30 }}>To</span>
                        <span style={{ fontSize: 13, color: "var(--text-primary)" }}>{currentDraft.draft.to}</span>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", width: 30 }}>Subj</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{currentDraft.draft.subject}</span>
                      </div>
                    </div>

                    {/* Body */}
                    <div style={{ padding: "18px 18px 24px", fontSize: 13, lineHeight: 1.7, color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>
                      {currentDraft.draft.body_text}
                    </div>
                  </div>

                  {/* Stats & Actions */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
                    <div style={{ fontSize: 11, color: "var(--text-tertiary)", display: "flex", gap: 14 }}>
                      <span>Subject: {currentDraft.draft.subject?.length ?? 0} chars {(currentDraft.draft.subject?.length ?? 0) > 72 ? " (long)" : ""}</span>
                      <span>Body: {currentDraft.draft.body_text?.length ?? 0} chars {(currentDraft.draft.body_text?.length ?? 0) > 1200 ? " (long)" : ""}</span>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Button onClick={() => copySubject(previewIndex)} variant="ghost" size="sm">Copy Subject</Button>
                      <Button
                        onClick={() => copyDraft(previewIndex)}
                        variant="secondary"
                        size="sm"
                      >
                        {currentDraft.copied ? "Copied" : "Copy Email"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
