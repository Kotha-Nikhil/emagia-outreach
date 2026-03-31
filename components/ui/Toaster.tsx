"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type ToastVariant = "default" | "success" | "error" | "warning" | "info";

type Toast = {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
};

type ToastContextValue = {
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children?: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = crypto.randomUUID();
      const next: Toast = {
        id,
        variant: "default",
        duration: 5000,
        ...t,
      };
      setToasts((prev) => [...prev, next]);
    },
    [],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        style={{
          position: "fixed",
          top: 16,
          right: 16,
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          pointerEvents: "none",
        }}
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export default function Toaster() {
  return <ToastProvider />;
}

const variantStyles: Record<ToastVariant, React.CSSProperties> = {
  default: {
    background: "var(--bg-elevated)",
    borderColor: "var(--border-default)",
    color: "var(--text-primary)",
  },
  success: {
    background: "rgba(16, 185, 129, 0.15)",
    borderColor: "var(--success)",
    color: "var(--success)",
  },
  error: {
    background: "rgba(239, 68, 68, 0.15)",
    borderColor: "var(--danger)",
    color: "var(--danger)",
  },
  warning: {
    background: "rgba(245, 158, 11, 0.15)",
    borderColor: "var(--warning)",
    color: "var(--warning)",
  },
  info: {
    background: "rgba(99, 102, 241, 0.15)",
    borderColor: "var(--info)",
    color: "var(--info)",
  },
};

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(onClose, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.duration, onClose]);

  const variant = toast.variant || "default";
  const styles = variantStyles[variant];

  return (
    <div
      style={{
        minWidth: 260,
        maxWidth: 380,
        borderRadius: 10,
        border: "1px solid",
        padding: "12px 16px",
        backdropFilter: "blur(12px)",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
        pointerEvents: "auto",
        animation: "fadeInUp 0.25s ease-out",
        ...styles,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
          {toast.title && (
            <div style={{ fontWeight: 600, fontSize: 13 }}>{toast.title}</div>
          )}
          {toast.description && (
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              {toast.description}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
            color: "var(--text-tertiary)",
            padding: 0,
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.toast;
}
