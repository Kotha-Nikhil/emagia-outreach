"use client";

import { useState, useEffect } from "react";
import { agentsApiUrl } from "@/lib/api/agents";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { Mail, Link2, Plus, Pencil, Trash2 } from "lucide-react";

interface FullTemplate {
  key: string;
  name: string;
  type: "email" | "linkedin";
  subject?: string;
  body?: string;
  message?: string;
}

function mapTemplateRows(rows: unknown, type: "email" | "linkedin"): FullTemplate[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((t) => {
    const o = t as Record<string, unknown>;
    return {
      key: String(o.key ?? ""),
      name: String(o.name ?? ""),
      type,
      subject: o.subject != null ? String(o.subject) : undefined,
      body: o.body != null ? String(o.body) : undefined,
      message: o.message != null ? String(o.message) : undefined,
    };
  });
}

export default function TemplatesManager() {
  const [templates, setTemplates] = useState<FullTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<FullTemplate | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTemplate, setNewTemplate] = useState<Partial<FullTemplate>>({ type: "email", name: "", key: "" });
  const toast = useToast();

  useEffect(() => { loadTemplates(); }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const fullEmailTemplates: unknown = await fetch(agentsApiUrl("settings/email-templates"))
        .then((r) => r.json())
        .catch(() => []);
      const fullLinkedinTemplates: unknown = await fetch(agentsApiUrl("settings/linkedin-templates"))
        .then((r) => r.json())
        .catch(() => []);
      setTemplates([...mapTemplateRows(fullEmailTemplates, "email"), ...mapTemplateRows(fullLinkedinTemplates, "linkedin")]);
    } catch {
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
    } finally { setLoading(false); }
  };

  const handleSaveTemplate = async (template: FullTemplate) => {
    try {
      const endpoint =
        template.type === "email"
          ? agentsApiUrl(`settings/email-templates/${template.key}`)
          : agentsApiUrl(`settings/linkedin-templates/${template.key}`);
      await fetch(endpoint, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(template) });
      toast({ title: "Template saved!", variant: "success" });
      setEditingTemplate(null);
      await loadTemplates();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const handleDeleteTemplate = async (template: FullTemplate) => {
    try {
      const endpoint =
        template.type === "email"
          ? agentsApiUrl(`settings/email-templates/${template.key}`)
          : agentsApiUrl(`settings/linkedin-templates/${template.key}`);
      await fetch(endpoint, { method: "DELETE" });
      toast({ title: "Template deleted", variant: "success" });
      await loadTemplates();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const handleAddTemplate = async () => {
    if (!newTemplate.name || !newTemplate.key) { toast({ title: "Name and key are required", variant: "error" }); return; }
    try {
      const endpoint =
        newTemplate.type === "email" ? agentsApiUrl("settings/email-templates") : agentsApiUrl("settings/linkedin-templates");
      await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTemplate) });
      toast({ title: "Template added!", variant: "success" });
      setShowAddModal(false);
      setNewTemplate({ type: "email", name: "", key: "" });
      await loadTemplates();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const emailTemplates = templates.filter(t => t.type === "email");
  const linkedinTemplates = templates.filter(t => t.type === "linkedin");

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton height={28} width={200} />
        <div className="flex flex-col gap-2">{[1, 2, 3].map(i => <Skeleton key={i} height={72} className="rounded-[var(--radius-lg)]" />)}</div>
        <Skeleton height={28} width={200} />
        <div className="flex flex-col gap-2">{[1, 2, 3].map(i => <Skeleton key={i} height={72} className="rounded-[var(--radius-lg)]" />)}</div>
      </div>
    );
  }

  const renderCard = (template: FullTemplate) => {
    const preview = template.type === "email" ? template.subject || template.body?.slice(0, 80) : template.message?.slice(0, 80);
    return (
      <Card key={`${template.type}-${template.key}`} className="!p-4 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-sm text-[var(--text-primary)]">{template.name}</h4>
          </div>
          {preview && (
            <p className="text-xs text-[var(--text-tertiary)] mt-1 truncate">
              {template.type === "email" && template.subject ? `Subject: ${preview}` : preview}
            </p>
          )}
        </div>
        <div className="flex gap-1.5 shrink-0">
          <Button variant="ghost" size="sm" onClick={() => setEditingTemplate(template)}><Pencil size={14} /></Button>
          <Button variant="ghost" size="sm" onClick={() => handleDeleteTemplate(template)} className="!text-[var(--danger)] hover:!bg-[var(--danger-light)]"><Trash2 size={14} /></Button>
        </div>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-end">
        <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}><Plus size={14} /> Add Template</Button>
      </div>

      <section>
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-7 h-7 rounded-lg bg-[var(--success-light)] flex items-center justify-center">
            <Mail size={14} className="text-[var(--success)]" />
          </div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Email Templates</h2>
          <span className="text-xs text-[var(--text-tertiary)]">({emailTemplates.length})</span>
        </div>
        <div className="flex flex-col gap-2">
          {emailTemplates.length === 0 ? (
            <div className="text-center py-8 text-[var(--text-tertiary)] text-sm">No email templates yet</div>
          ) : emailTemplates.map(renderCard)}
        </div>
      </section>

      <section>
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-7 h-7 rounded-lg bg-[var(--card-blue-light)] flex items-center justify-center">
            <Link2 size={14} className="text-[var(--card-blue)]" />
          </div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">LinkedIn Templates</h2>
          <span className="text-xs text-[var(--text-tertiary)]">({linkedinTemplates.length})</span>
        </div>
        <div className="flex flex-col gap-2">
          {linkedinTemplates.length === 0 ? (
            <div className="text-center py-8 text-[var(--text-tertiary)] text-sm">No LinkedIn templates yet</div>
          ) : linkedinTemplates.map(renderCard)}
        </div>
      </section>

      {editingTemplate && (
        <Modal open onClose={() => setEditingTemplate(null)} title="Edit Template" footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setEditingTemplate(null)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={() => handleSaveTemplate(editingTemplate)}>Save Template</Button>
          </div>
        }>
          <div className="flex flex-col gap-4">
            <Input label="Name" value={editingTemplate.name} onChange={e => setEditingTemplate({ ...editingTemplate, name: e.target.value })} />
            {editingTemplate.type === "email" && (
              <>
                <Input label="Subject Line" value={editingTemplate.subject || ""} onChange={e => setEditingTemplate({ ...editingTemplate, subject: e.target.value })} />
                <div>
                  <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Body</label>
                  <textarea value={editingTemplate.body || ""} onChange={e => setEditingTemplate({ ...editingTemplate, body: e.target.value })} rows={10} placeholder="Use {first_name}, {company_name}, etc." className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
                </div>
              </>
            )}
            {editingTemplate.type === "linkedin" && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Message</label>
                <textarea value={editingTemplate.message || ""} onChange={e => setEditingTemplate({ ...editingTemplate, message: e.target.value })} rows={6} placeholder="Use {first_name}, {company_name}, etc." className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
              </div>
            )}
          </div>
        </Modal>
      )}

      {showAddModal && (
        <Modal open onClose={() => setShowAddModal(false)} title="Add New Template" footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAddTemplate}>Add Template</Button>
          </div>
        }>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Select label="Type" value={newTemplate.type || "email"} onChange={v => setNewTemplate({ ...newTemplate, type: v as "email" | "linkedin" })} options={[{ value: "email", label: "Email" }, { value: "linkedin", label: "LinkedIn" }]} />
              <Input label="Key (unique identifier)" placeholder="my_template" value={newTemplate.key} onChange={e => setNewTemplate({ ...newTemplate, key: e.target.value.toLowerCase().replace(/\s+/g, "_") })} />
            </div>
            <Input label="Name" placeholder="My Custom Template" value={newTemplate.name} onChange={e => setNewTemplate({ ...newTemplate, name: e.target.value })} />
            {newTemplate.type === "email" && (
              <>
                <Input label="Subject Line" value={newTemplate.subject || ""} onChange={e => setNewTemplate({ ...newTemplate, subject: e.target.value })} />
                <div>
                  <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Body</label>
                  <textarea value={newTemplate.body || ""} onChange={e => setNewTemplate({ ...newTemplate, body: e.target.value })} rows={6} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
                </div>
              </>
            )}
            {newTemplate.type === "linkedin" && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Message</label>
                <textarea value={newTemplate.message || ""} onChange={e => setNewTemplate({ ...newTemplate, message: e.target.value })} rows={4} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
