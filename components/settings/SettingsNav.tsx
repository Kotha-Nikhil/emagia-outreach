"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/settings/templates", label: "Templates" },
  { href: "/settings/products", label: "Products" },
  { href: "/settings/knowledge", label: "Knowledge Base" },
  { href: "/settings/models", label: "Model Config" },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav style={{ width: 200, flexShrink: 0, paddingTop: 4 }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "var(--text-tertiary)",
          padding: "0 12px",
          marginBottom: 12,
        }}
      >
        Settings
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "block",
                padding: "10px 14px",
                borderRadius: 8,
                borderLeft: isActive
                  ? "3px solid var(--accent-primary)"
                  : "3px solid transparent",
                background: isActive ? "var(--accent-subtle)" : "transparent",
                color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                textDecoration: "none",
                fontSize: 13,
                fontWeight: isActive ? 600 : 500,
                transition: "background 0.15s, color 0.15s",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
