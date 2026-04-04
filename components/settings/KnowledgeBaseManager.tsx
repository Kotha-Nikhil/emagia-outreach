"use client";

import { useState, useEffect, useRef } from "react";

const AGENTS_API_URL = process.env.NEXT_PUBLIC_AGENTS_API_URL || "http://localhost:8000";

interface KnowledgeDoc {
  id: string;
  filename: string;
  file_type: string;
  uploaded_at: string;
  chunks_count: number;
  status: "processing" | "ready" | "error";
}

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

function FileIcon({ type }: { type: string }) {
  const color = type === "pdf" ? "#EF4444" : type === "txt" ? "#94A3B8" : "#6366F1";
  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: 8,
        background: `${color}15`,
        border: `1px solid ${color}30`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 1H4a1 1 0 00-1 1v12a1 1 0 001 1h8a1 1 0 001-1V5L9 1z" />
        <polyline points="9,1 9,5 13,5" />
        {type === "pdf" && <text x="4.5" y="12" fill={color} stroke="none" fontSize="4.5" fontWeight="700" fontFamily="sans-serif">PDF</text>}
        {type === "txt" && (
          <>
            <line x1="5" y1="8" x2="11" y2="8" />
            <line x1="5" y1="10.5" x2="9" y2="10.5" />
          </>
        )}
        {type !== "pdf" && type !== "txt" && (
          <>
            <line x1="5" y1="8" x2="11" y2="8" />
            <line x1="5" y1="10.5" x2="11" y2="10.5" />
          </>
        )}
      </svg>
    </div>
  );
}

function StatusBadge({ status }: { status: KnowledgeDoc["status"] }) {
  const config = {
    ready: { bg: "rgba(16, 185, 129, 0.12)", color: "var(--success)", label: "Ready" },
    processing: { bg: "rgba(245, 158, 11, 0.12)", color: "var(--warning)", label: "Processing" },
    error: { bg: "rgba(239, 68, 68, 0.12)", color: "var(--danger)", label: "Error" },
  }[status];

  return (
    <span
      style={{
        padding: "3px 8px",
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 600,
        background: config.bg,
        color: config.color,
      }}
    >
      {config.label}
    </span>
  );
}

export default function KnowledgeBaseManager() {
  const [documents, setDocuments] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total_docs: number; total_chunks: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
    loadStats();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/knowledge/documents`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (e) {
      console.error("Failed to load documents:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/knowledge/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Failed to load stats:", e);
    }
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/knowledge/upload`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        setSuccess(`Uploaded ${result.uploaded_count} files!`);
        setTimeout(() => setSuccess(null), 3000);
        await loadDocuments();
        await loadStats();
      } else {
        const err = await response.json();
        setError(err.detail || "Upload failed");
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;

    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/knowledge/documents/${docId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setSuccess("Document deleted");
        setTimeout(() => setSuccess(null), 2000);
        await loadDocuments();
        await loadStats();
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleReindex = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/knowledge/reindex`, {
        method: "POST",
      });

      if (response.ok) {
        setSuccess("Knowledge base reindexed!");
        setTimeout(() => setSuccess(null), 3000);
        await loadStats();
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            Knowledge Base
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: "4px 0 0" }}>
            Upload documents to enhance AI with product knowledge
          </p>
        </div>
        <button
          onClick={handleReindex}
          disabled={loading}
          style={{ ...btnSecondary, opacity: loading ? 0.5 : 1 }}
        >
          Reindex All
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

      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div
            style={{
              padding: 20,
              borderRadius: 10,
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent-primary)" }}>
              {stats.total_docs}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>
              Total Documents
            </div>
          </div>
          <div
            style={{
              padding: 20,
              borderRadius: 10,
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--info)" }}>
              {stats.total_chunks}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>
              Knowledge Chunks
            </div>
          </div>
        </div>
      )}

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
        style={{
          padding: 48,
          borderRadius: 12,
          border: `2px dashed ${dragOver ? "var(--accent-primary)" : "var(--border-default)"}`,
          background: dragOver ? "var(--accent-subtle)" : "var(--bg-secondary)",
          textAlign: "center",
          cursor: "pointer",
          transition: "border-color 0.15s, background 0.15s",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.doc,.docx"
          multiple
          style={{ display: "none" }}
          onChange={(e) => handleUpload(e.target.files)}
        />
        {uploading ? (
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--accent-primary)" }}>
              Uploading & Processing...
            </div>
          </div>
        ) : (
          <div>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 12px", display: "block" }}>
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
              Drop files here or click to upload
            </div>
            <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>
              Supports PDF, TXT, MD, DOC, DOCX
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          borderRadius: 12,
          background: "var(--bg-secondary)",
          border: "1px solid var(--border-subtle)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 2h5c1.1 0 2 .9 2 2v13c0-.55-.45-1-1-1H2V2z" />
            <path d="M16 2h-5c-1.1 0-2 .9-2 2v13c0-.55.45-1 1-1h6V2z" />
          </svg>
          <span style={{ fontWeight: 600, fontSize: 14, color: "var(--text-primary)" }}>
            Indexed Documents
          </span>
          <span style={{ fontSize: 12, color: "var(--text-tertiary)" }}>({documents.length})</span>
        </div>

        {documents.length === 0 ? (
          <div style={{ padding: 56, textAlign: "center" }}>
            <svg width="36" height="36" viewBox="0 0 16 16" fill="none" stroke="var(--text-tertiary)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 12px", display: "block", opacity: 0.4 }}>
              <path d="M9 1H4a1 1 0 00-1 1v12a1 1 0 001 1h8a1 1 0 001-1V5L9 1z" />
              <polyline points="9,1 9,5 13,5" />
            </svg>
            <div style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: 14 }}>No documents yet</div>
            <div style={{ color: "var(--text-tertiary)", fontSize: 13, marginTop: 4 }}>
              Upload PDF files to build your knowledge base
            </div>
          </div>
        ) : (
          <div style={{ maxHeight: 400, overflowY: "auto" }}>
            {documents.map((doc, idx) => (
              <div
                key={doc.id}
                style={{
                  padding: "14px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderTop: idx > 0 ? "1px solid var(--border-subtle)" : "none",
                  transition: "background 0.1s",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                  <FileIcon type={doc.file_type} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 500,
                        fontSize: 13,
                        color: "var(--text-primary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {doc.filename}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 2 }}>
                      {doc.chunks_count} chunks &middot; {formatDate(doc.uploaded_at)}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                  <StatusBadge status={doc.status} />
                  <button
                    onClick={() => handleDelete(doc.id)}
                    style={{
                      padding: "5px 8px",
                      borderRadius: 6,
                      background: "transparent",
                      border: "1px solid transparent",
                      color: "var(--danger)",
                      cursor: "pointer",
                      fontSize: 12,
                      fontWeight: 500,
                      transition: "background 0.15s, border-color 0.15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.borderColor = "rgba(239,68,68,0.2)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "transparent"; }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
