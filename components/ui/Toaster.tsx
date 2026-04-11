"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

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

const variantBorder: Record<ToastVariant, string> = {
  default: "border-l-[var(--accent-primary)]",
  success: "border-l-[var(--success)]",
  error: "border-l-[var(--danger)]",
  warning: "border-l-[var(--warning)]",
  info: "border-l-[var(--info)]",
};

export function ToastProvider({ children }: { children?: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = crypto.randomUUID();
      const next: Toast = { id, variant: "default", duration: 5000, ...t };
      setToasts((prev) => [...prev, next]);
    },
    [],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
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

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(onClose, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.duration, onClose]);

  const variant = toast.variant || "default";

  return (
    <div
      className={`
        min-w-[260px] max-w-[380px] rounded-[var(--radius-md)]
        bg-[var(--bg-card)] shadow-[var(--shadow-lg)]
        border-l-4 ${variantBorder[variant]}
        px-4 py-3 pointer-events-auto
        animate-[fadeInUp_0.25s_ease-out]
      `}
    >
      <div className="flex justify-between gap-3">
        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
          {toast.title && (
            <div className="font-semibold text-[13px] text-[var(--text-primary)]">{toast.title}</div>
          )}
          {toast.description && (
            <div className="text-xs text-[var(--text-secondary)]">{toast.description}</div>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer"
        >
          <X size={14} />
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
