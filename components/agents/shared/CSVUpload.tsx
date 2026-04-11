"use client";

import { useRef, useState } from "react";
import { Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface CSVUploadProps {
  onUpload: (file: File) => Promise<void>;
  onDownloadTemplate?: () => void;
}

export function CSVUpload({ onUpload, onDownloadTemplate }: CSVUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f && f.name.endsWith(".csv")) handleFile(f);
        }}
        onClick={() => fileRef.current?.click()}
        className={`
          flex flex-col items-center justify-center gap-2 p-8 rounded-[var(--radius-md)]
          border-2 border-dashed cursor-pointer transition-colors
          ${dragging ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]" : "border-[var(--border-input)] hover:border-[var(--text-tertiary)]"}
        `}
      >
        <Upload size={24} className="text-[var(--text-tertiary)]" />
        <span className="text-sm text-[var(--text-secondary)] font-medium">
          {uploading ? "Uploading..." : "Drop CSV here or click to browse"}
        </span>
        <span className="text-[11px] text-[var(--text-tertiary)]">Must include: name, email columns</span>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      {onDownloadTemplate && (
        <Button onClick={onDownloadTemplate} variant="ghost" size="sm" className="self-start">
          <Download size={14} />
          Download CSV Template
        </Button>
      )}
    </div>
  );
}
