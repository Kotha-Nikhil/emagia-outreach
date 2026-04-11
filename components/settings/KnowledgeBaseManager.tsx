"use client";

import { useState, useEffect, useRef } from "react";
import { agentsApiUrl } from "@/lib/api/agents";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { Upload, FileText, Trash2, RefreshCw, BookOpen } from "lucide-react";
import clsx from "clsx";

interface KnowledgeDoc {
  id: string;
  filename: string;
  file_type: string;
  uploaded_at: string;
  chunks_count: number;
  status: "processing" | "ready" | "error";
}

export default function KnowledgeBaseManager() {
  const [documents, setDocuments] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState<{ total_docs: number; total_chunks: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => { loadDocuments(); loadStats(); }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const response = await fetch(agentsApiUrl("settings/knowledge/documents"));
      if (response.ok) setDocuments(await response.json());
    } catch {
      /* agents API down — avoid console.error (Next dev overlay) */
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(agentsApiUrl("settings/knowledge/stats"));
      if (response.ok) setStats(await response.json());
    } catch {
      /* agents API down */
    }
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) formData.append("files", files[i]);
    try {
      const response = await fetch(agentsApiUrl("settings/knowledge/upload"), { method: "POST", body: formData });
      if (response.ok) {
        const result = await response.json();
        toast({ title: `Uploaded ${result.uploaded_count} files!`, variant: "success" });
        await loadDocuments(); await loadStats();
      } else {
        const err = await response.json();
        toast({ title: err.detail || "Upload failed", variant: "error" });
      }
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      const response = await fetch(agentsApiUrl(`settings/knowledge/documents/${docId}`), { method: "DELETE" });
      if (response.ok) { toast({ title: "Document deleted", variant: "success" }); await loadDocuments(); await loadStats(); }
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const handleReindex = async () => {
    setLoading(true);
    try {
      const response = await fetch(agentsApiUrl("settings/knowledge/reindex"), { method: "POST" });
      if (response.ok) { toast({ title: "Knowledge base reindexed!", variant: "success" }); await loadStats(); }
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    } finally { setLoading(false); }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const statusVariant = (status: KnowledgeDoc["status"]): "success" | "warning" | "danger" => ({ ready: "success" as const, processing: "warning" as const, error: "danger" as const })[status];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Button variant="ghost" size="sm" onClick={handleReindex} disabled={loading}><RefreshCw size={14} /> Reindex All</Button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-4">
          <div className="px-5 py-4 rounded-[var(--radius-lg)] bg-[var(--card-blue-light)]">
            <div className="text-2xl font-bold text-[var(--card-blue)] font-mono">{stats.total_docs}</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">Total Documents</div>
          </div>
          <div className="px-5 py-4 rounded-[var(--radius-lg)] bg-[var(--card-purple-light)]">
            <div className="text-2xl font-bold text-[var(--card-purple)] font-mono">{stats.total_chunks}</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">Knowledge Chunks</div>
          </div>
        </div>
      )}

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); e.stopPropagation(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
        className={clsx(
          "p-12 rounded-[var(--radius-lg)] border-2 border-dashed text-center cursor-pointer transition-all",
          dragOver ? "border-[var(--accent-primary)] bg-[var(--accent-primary-light)]" : "border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/40"
        )}
      >
        <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md,.doc,.docx" multiple className="hidden" onChange={e => handleUpload(e.target.files)} />
        {uploading ? (
          <div className="text-sm font-semibold text-[var(--accent-primary)]">Uploading & Processing...</div>
        ) : (
          <>
            <Upload size={28} className="mx-auto mb-3 text-[var(--text-tertiary)]" />
            <div className="text-sm font-semibold text-[var(--text-primary)]">Drop files here or click to upload</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">Supports PDF, TXT, MD, DOC, DOCX</div>
          </>
        )}
      </div>

      <Card hover={false}>
        <div className="flex items-center gap-2 mb-4">
          <BookOpen size={16} className="text-[var(--text-secondary)]" />
          <h3 className="font-semibold text-sm text-[var(--text-primary)]">Indexed Documents</h3>
          <span className="text-xs text-[var(--text-tertiary)]">({documents.length})</span>
        </div>

        {loading ? (
          <div className="flex flex-col gap-2">{[1, 2, 3].map(i => <Skeleton key={i} height={52} className="rounded-lg" />)}</div>
        ) : documents.length === 0 ? (
          <EmptyState icon={FileText} title="No documents yet" description="Upload PDF files to build your knowledge base" />
        ) : (
          <div className="max-h-[400px] overflow-y-auto -mx-5 px-5">
            {documents.map((doc, idx) => (
              <div key={doc.id} className={clsx("flex items-center justify-between py-3", idx > 0 && "border-t border-[var(--border-default)]")}>
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={clsx(
                    "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                    doc.file_type === "pdf" ? "bg-[var(--danger-light)]" : "bg-[var(--card-blue-light)]"
                  )}>
                    <FileText size={16} className={doc.file_type === "pdf" ? "text-[var(--danger)]" : "text-[var(--card-blue)]"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{doc.filename}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{doc.chunks_count} chunks &middot; {formatDate(doc.uploaded_at)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge variant={statusVariant(doc.status)}>{doc.status === "ready" ? "Ready" : doc.status === "processing" ? "Processing" : "Error"}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.id)} className="!text-[var(--danger)] hover:!bg-[var(--danger-light)]"><Trash2 size={14} /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
