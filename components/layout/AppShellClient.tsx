"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import {
  LayoutDashboard,
  Mail,
  Link2,
  Target,
  Search,
  Calendar,
  FileText,
  Package,
  BookOpen,
  Settings,
  ChevronLeft,
  LogOut,
  Menu,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const navSections: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { href: "/email", label: "Email Campaign", icon: <Mail size={20} /> },
      { href: "/linkedin", label: "LinkedIn DM", icon: <Link2 size={20} /> },
      { href: "/intent", label: "Intent Signals", icon: <Target size={20} /> },
      { href: "/leads", label: "Lead Discovery", icon: <Search size={20} /> },
      { href: "/meetings", label: "Meetings", icon: <Calendar size={20} /> },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/settings/templates", label: "Templates", icon: <FileText size={20} /> },
      { href: "/settings/products", label: "Products", icon: <Package size={20} /> },
      { href: "/settings/knowledge", label: "Knowledge Base", icon: <BookOpen size={20} /> },
      { href: "/settings/models", label: "Model Config", icon: <Settings size={20} /> },
    ],
  },
];

interface AppShellClientProps {
  children: React.ReactNode;
  userEmail: string | null;
  workspaceName: string;
}

export function AppShellClient({ children, userEmail, workspaceName }: AppShellClientProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const initial = userEmail?.charAt(0).toUpperCase() ?? "U";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="shrink-0 px-5 py-5 border-b border-[var(--border-light)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--accent-primary)] to-[var(--card-purple)] flex items-center justify-center text-white font-bold text-sm tracking-wide shrink-0">
            SCC
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="font-bold text-[15px] text-[var(--text-primary)] leading-tight truncate">
                  Sales Command
                </div>
                {isAppDemoEnabled() && (
                  <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--card-amber-light)] text-[var(--card-amber)]">
                    Demo
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)]">Center</div>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-6">
        {navSections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)] px-2 mb-1.5">
                {section.label}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={clsx(
                      "flex items-center gap-2.5 h-11 rounded-[var(--radius-md)] text-[13px] font-medium transition-all duration-150 no-underline relative",
                      collapsed ? "justify-center px-0" : "px-3",
                      active
                        ? "bg-[var(--accent-primary-light)] text-[var(--accent-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-input)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent-primary)]" />
                    )}
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-[var(--border-light)] p-3">
        {userEmail && (
          <div className={clsx("flex items-center gap-2.5 px-2 py-2 mb-1", collapsed && "justify-center")}>
            <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-white text-xs font-semibold shrink-0">
              {initial}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                  {userEmail}
                </div>
                <div className="text-[11px] text-[var(--text-tertiary)]">{workspaceName}</div>
              </div>
            )}
          </div>
        )}
        <div className="flex gap-1">
          {!collapsed && (
            <Link
              href="/settings/products"
              className="flex-1 flex items-center justify-center gap-2 h-9 rounded-[var(--radius-sm)] text-[var(--text-tertiary)] hover:bg-[var(--bg-input)] hover:text-[var(--text-primary)] transition-colors text-xs font-medium no-underline"
            >
              <Settings size={14} />
              Settings
            </Link>
          )}
          <button
            onClick={handleLogout}
            className={clsx(
              "flex items-center justify-center gap-2 h-9 rounded-[var(--radius-sm)] text-[var(--text-tertiary)] hover:bg-[var(--danger-light)] hover:text-[var(--danger)] transition-colors text-xs font-medium cursor-pointer",
              collapsed ? "w-full" : "flex-1",
            )}
          >
            <LogOut size={14} />
            {!collapsed && "Logout"}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)]">
      {/* Desktop sidebar */}
      <aside
        className={clsx(
          "hidden md:flex flex-col fixed top-0 left-0 bottom-0 z-40 bg-[var(--bg-sidebar)] border-r border-[var(--border-light)] transition-all duration-300",
          collapsed ? "w-[72px]" : "w-[260px]",
        )}
      >
        {sidebarContent}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={clsx(
            "absolute -right-3 top-[72px] w-6 h-6 rounded-full bg-[var(--bg-card)] border border-[var(--border-light)] shadow-[var(--shadow-sm)]",
            "flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer transition-all duration-200",
          )}
        >
          <ChevronLeft size={14} className={clsx("transition-transform duration-300", collapsed && "rotate-180")} />
        </button>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={clsx(
          "md:hidden fixed top-0 left-0 bottom-0 z-50 w-[260px] bg-[var(--bg-sidebar)] border-r border-[var(--border-light)] flex flex-col transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main content */}
      <main
        className={clsx(
          "flex-1 min-h-screen transition-all duration-300",
          collapsed ? "md:ml-[72px]" : "md:ml-[260px]",
        )}
      >
        {/* Mobile header */}
        <div className="md:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 bg-[var(--bg-sidebar)] border-b border-[var(--border-light)]">
          <button
            onClick={() => setMobileOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--bg-input)] cursor-pointer"
          >
            <Menu size={20} />
          </button>
          <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-gradient-to-br from-[var(--accent-primary)] to-[var(--card-purple)] flex items-center justify-center text-white font-bold text-[10px]">
            SCC
          </div>
          <span className="font-bold text-sm text-[var(--text-primary)]">Sales Command Center</span>
        </div>

        <div className="p-6 md:p-8 lg:px-10" style={{ background: "var(--bg-page-gradient)", minHeight: "100%" }}>
          {children}
        </div>
      </main>
    </div>
  );
}
