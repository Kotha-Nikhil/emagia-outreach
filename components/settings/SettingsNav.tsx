"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, FileText, BookOpen, Settings as SettingsIcon } from "lucide-react";
import clsx from "clsx";

const navItems = [
  { href: "/settings/templates", label: "Templates", icon: FileText },
  { href: "/settings/products", label: "Products", icon: Package },
  { href: "/settings/knowledge", label: "Knowledge Base", icon: BookOpen },
  { href: "/settings/models", label: "Model Config", icon: SettingsIcon },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 border-b border-[var(--border-default)] pb-px overflow-x-auto">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap rounded-t-lg border-b-2 -mb-px no-underline",
              isActive
                ? "border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--accent-primary-light)]"
                : "border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-input)]"
            )}
          >
            <Icon size={16} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
