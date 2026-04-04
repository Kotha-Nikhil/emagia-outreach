"use client";

import { useState, useEffect } from "react";
import { getEmailTemplates, getLinkedInTemplates, type Template } from "@/lib/api/agents";

const AGENTS_API_URL = process.env.NEXT_PUBLIC_AGENTS_API_URL || "http://localhost:8000";

interface FullTemplate {
  key: string;
  name: string;
  type: "email" | "linkedin";
  subject?: string;
  body?: string;
  message?: string;
}

const cardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 10,
  background: "var(--bg-tertiary)",
  border: "1px solid var(--border-subtle)",
  transition: "border-color 0.15s",
  cursor: "default",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: 8,
  background: "var(--bg-tertiary)",
  border: "1px solid var(--border-default)",
  color: "var(--text-primary)",
  fontSize: 13,
  outline: "none",
  fontFamily: "inherit",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 500,
  color: "var(--text-tertiary)",
  marginBottom: 4,
};

const btnPrimary: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: 8,
  background: "var(--accent-primary)",
  color: "#fff",
  fontSize: 13,
  fontWeight: 600,
  border: "none",
  cursor: "pointer",
  transition: "background 0.15s",
};

const btnSecondary: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: 8,
  background: "var(--bg-tertiary)",
  color: "var(--text-secondary)",
  fontSize: 13,
  fontWeight: 500,
  border: "1px solid var(--border-default)",
  cursor: "pointer",
  transition: "background 0.15s",
};

const btnDanger: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 6,
  background: "rgba(239, 68, 68, 0.1)",
  color: "var(--danger)",
  fontSize: 12,
  fontWeight: 500,
  border: "1px solid rgba(239, 68, 68, 0.2)",
  cursor: "pointer",
  transition: "background 0.15s",
};

export default function TemplatesManager() {
  const [templates, setTemplates] = useState<FullTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<FullTemplate | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTemplate, setNewTemplate] = useState<Partial<FullTemplate>>({ type: "email", name: "", key: "" });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const [emailTmpl, linkedinTmpl] = await Promise.all([
        getEmailTemplates(),
        getLinkedInTemplates(),
      ]);

      const fullEmailTemplates = await fetch(`${AGENTS_API_URL}/api/v1/settings/email-templates`).then(r => r.json()).catch(() => []);
      const fullLinkedinTemplates = await fetch(`${AGENTS_API_URL}/api/v1/settings/linkedin-templates`).then(r => r.json()).catch(() => []);

      setTemplates([
        ...fullEmailTemplates.map((t: any) => ({ ...t, type: "email" as const })),
        ...fullLinkedinTemplates.map((t: any) => ({ ...t, type: "linkedin" as const })),
      ]);
    } catch (e) {
      console.error(e);
      setTemplates([
        { key: "ar_visibility", name: "AR Visibility - Version 1", type: "email", subject: "Enterprise AR teams still lack real-time receivables visibility" },
        { key: "multi_erp_risk", name: "Multi-ERP Risk View - Version 2", type: "email", subject: "Single view of risk across your ERPs" },
        { key: "custom", name: "AI-Generated Custom", type: "email" },
        { key: "connection_request", name: "Connection Request", type: "linkedin" },
        { key: "ar_pain_point", name: "AR Pain Point", type: "linkedin" },
        { key: "dso_reduction", name: "DSO Reduction", type: "linkedin" },
        { key: "follow_up", name: "Follow-Up", type: "linkedin" },
        { key: "custom", name: "AI-Generated Custom", type: "linkedin" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async (template: FullTemplate) => {
    try {
      const endpoint = template.type === "email"
        ? `${AGENTS_API_URL}/api/v1/settings/email-templates/${template.key}`
        : `${AGENTS_API_URL}/api/v1/settings/linkedin-templates/${template.key}`;

      await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(template),
      });

      setSuccess("Template saved!");
      setTimeout(() => setSuccess(null), 2000);
      setEditingTemplate(null);
      await loadTemplates();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleDeleteTemplate = async (template: FullTemplate) => {
    if (!confirm("Delete this template?")) return;
    try {
      const endpoint = template.type === "email"
        ? `${AGENTS_API_URL}/api/v1/settings/email-templates/${template.key}`
        : `${AGENTS_API_URL}/api/v1/settings/linkedin-templates/${template.key}`;

      await fetch(endpoint, { method: "DELETE" });
      setSuccess("Template deleted");
      setTimeout(() => setSuccess(null), 2000);
      await loadTemplates();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleAddTemplate = async () => {
    if (!newTemplate.name || !newTemplate.key) {
      setError("Name and key are required");
      return;
    }

    try {
      const endpoint = newTemplate.type === "email"
        ? `${AGENTS_API_URL}/api/v1/settings/email-templates`
        : `${AGENTS_API_URL}/api/v1/settings/linkedin-templates`;

      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTemplate),
      });

      setSuccess("Template added!");
      setTimeout(() => setSuccess(null), 2000);
      setShowAddModal(false);
      setNewTemplate({ type: "email", name: "", key: "" });
      await loadTemplates();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const emailTemplates = templates.filter(t => t.type === "email");
  const linkedinTemplates = templates.filter(t => t.type === "linkedin");

  const renderTemplateCard = (template: FullTemplate) => {
    const preview = template.type === "email"
      ? template.subject || template.body?.slice(0, 80)
      : template.message?.slice(0, 80);

    return (
      <div key={`${template.type}-${template.key}`} style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-primary)" }}>
              {template.name}
            </div>
            {preview && (
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-tertiary)",
                  marginTop: 6,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {template.type === "email" && template.subject ? `Subject: ${preview}` : preview}
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <button
              onClick={() => setEditingTemplate(template)}
              style={{ ...btnSecondary, padding: "6px 10px", fontSize: 12 }}
            >
              Edit
            </button>
            <button onClick={() => handleDeleteTemplate(template)} style={btnDanger}>
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 64 }}>
        <div style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Loading templates...</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            Message Templates
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: "4px 0 0" }}>
            Manage email and LinkedIn message templates
          </p>
        </div>
        <button onClick={() => setShowAddModal(true)} style={btnPrimary}>
          Add Template
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 8,
            background: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            color: "var(--danger)",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {error}
          <button
            onClick={() => setError(null)}
            style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: 16 }}
          >
            x
          </button>
        </div>
      )}
      {success && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 8,
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(16, 185, 129, 0.2)",
            color: "var(--success)",
            fontSize: 13,
          }}
        >
          {success}
        </div>
      )}

      <section>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: "rgba(16, 185, 129, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="var(--success)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="3" width="16" height="12" rx="2" />
              <path d="M1 5l8 5 8-5" />
            </svg>
          </div>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>
            Email Templates
          </h2>
          <span style={{ fontSize: 12, color: "var(--text-tertiary)" }}>({emailTemplates.length})</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {emailTemplates.map(renderTemplateCard)}
          {emailTemplates.length === 0 && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-tertiary)", fontSize: 13 }}>
              No email templates yet
            </div>
          )}
        </div>
      </section>

      <section>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: "rgba(59, 130, 246, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="var(--accent-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="6" width="3" height="11" rx="0.5" />
              <circle cx="2.5" cy="3" r="1.5" />
              <path d="M7 17V10.5c0-2 1-3 3-3s3 1 3 3V17" />
              <line x1="7" y1="6" x2="7" y2="17" />
            </svg>
          </div>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>
            LinkedIn Templates
          </h2>
          <span style={{ fontSize: 12, color: "var(--text-tertiary)" }}>({linkedinTemplates.length})</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {linkedinTemplates.map(renderTemplateCard)}
          {linkedinTemplates.length === 0 && (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-tertiary)", fontSize: 13 }}>
              No LinkedIn templates yet
            </div>
          )}
        </div>
      </section>

      {editingTemplate && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--bg-secondary)",
              borderRadius: 12,
              border: "1px solid var(--border-subtle)",
              padding: 24,
              maxWidth: 640,
              width: "100%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 20px" }}>
              Edit Template
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={labelStyle}>Name</label>
                <input
                  value={editingTemplate.name}
                  onChange={e => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                  style={inputStyle}
                />
              </div>
              {editingTemplate.type === "email" && (
                <>
                  <div>
                    <label style={labelStyle}>Subject Line</label>
                    <input
                      value={editingTemplate.subject || ""}
                      onChange={e => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Body</label>
                    <textarea
                      value={editingTemplate.body || ""}
                      onChange={e => setEditingTemplate({ ...editingTemplate, body: e.target.value })}
                      rows={10}
                      placeholder="Use {first_name}, {company_name}, etc. for placeholders"
                      style={{ ...inputStyle, resize: "none", fontFamily: "var(--font-mono)", fontSize: 12 }}
                    />
                  </div>
                </>
              )}
              {editingTemplate.type === "linkedin" && (
                <div>
                  <label style={labelStyle}>Message</label>
                  <textarea
                    value={editingTemplate.message || ""}
                    onChange={e => setEditingTemplate({ ...editingTemplate, message: e.target.value })}
                    rows={6}
                    placeholder="Use {first_name}, {company_name}, etc. for placeholders"
                    style={{ ...inputStyle, resize: "none" }}
                  />
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
              <button onClick={() => setEditingTemplate(null)} style={btnSecondary}>Cancel</button>
              <button onClick={() => handleSaveTemplate(editingTemplate)} style={btnPrimary}>Save Template</button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--bg-secondary)",
              borderRadius: 12,
              border: "1px solid var(--border-subtle)",
              padding: 24,
              maxWidth: 640,
              width: "100%",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 20px" }}>
              Add New Template
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Type</label>
                  <select
                    value={newTemplate.type}
                    onChange={e => setNewTemplate({ ...newTemplate, type: e.target.value as "email" | "linkedin" })}
                    style={inputStyle}
                  >
                    <option value="email">Email</option>
                    <option value="linkedin">LinkedIn</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Key (unique identifier)</label>
                  <input
                    value={newTemplate.key}
                    onChange={e => setNewTemplate({ ...newTemplate, key: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    style={inputStyle}
                    placeholder="my_template"
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Name</label>
                <input
                  value={newTemplate.name}
                  onChange={e => setNewTemplate({ ...newTemplate, name: e.target.value })}
                  style={inputStyle}
                  placeholder="My Custom Template"
                />
              </div>
              {newTemplate.type === "email" && (
                <>
                  <div>
                    <label style={labelStyle}>Subject Line</label>
                    <input
                      value={newTemplate.subject || ""}
                      onChange={e => setNewTemplate({ ...newTemplate, subject: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Body</label>
                    <textarea
                      value={newTemplate.body || ""}
                      onChange={e => setNewTemplate({ ...newTemplate, body: e.target.value })}
                      rows={6}
                      style={{ ...inputStyle, resize: "none" }}
                    />
                  </div>
                </>
              )}
              {newTemplate.type === "linkedin" && (
                <div>
                  <label style={labelStyle}>Message</label>
                  <textarea
                    value={newTemplate.message || ""}
                    onChange={e => setNewTemplate({ ...newTemplate, message: e.target.value })}
                    rows={4}
                    style={{ ...inputStyle, resize: "none" }}
                  />
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
              <button onClick={() => setShowAddModal(false)} style={btnSecondary}>Cancel</button>
              <button onClick={handleAddTemplate} style={btnPrimary}>Add Template</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
