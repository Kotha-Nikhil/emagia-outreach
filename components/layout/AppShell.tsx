import { getOptionalSession } from "@/lib/auth/guards";
import Link from "next/link";
import { SidebarToggle } from "./SidebarToggle";

const navSections = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "grid" },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { href: "/email", label: "Email Campaign", icon: "mail" },
      { href: "/linkedin", label: "LinkedIn DM", icon: "linkedin" },
      { href: "/intent", label: "Intent Signals", icon: "signal" },
      { href: "/leads", label: "Lead Discovery", icon: "search" },
      { href: "/meetings", label: "Meetings", icon: "calendar" },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/settings/templates", label: "Templates", icon: "template" },
      { href: "/settings/products", label: "Products", icon: "box" },
      { href: "/settings/knowledge", label: "Knowledge Base", icon: "book" },
    ],
  },
];

const icons: Record<string, React.ReactNode> = {
  grid: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="1" width="6" height="6" rx="1" />
      <rect x="11" y="1" width="6" height="6" rx="1" />
      <rect x="1" y="11" width="6" height="6" rx="1" />
      <rect x="11" y="11" width="6" height="6" rx="1" />
    </svg>
  ),
  mail: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="16" height="12" rx="2" />
      <path d="M1 5l8 5 8-5" />
    </svg>
  ),
  linkedin: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="6" width="3" height="11" rx="0.5" />
      <circle cx="2.5" cy="3" r="1.5" />
      <path d="M7 17V10.5c0-2 1-3 3-3s3 1 3 3V17" />
      <line x1="7" y1="6" x2="7" y2="17" />
    </svg>
  ),
  signal: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="15" x2="3" y2="11" />
      <line x1="7" y1="15" x2="7" y2="8" />
      <line x1="11" y1="15" x2="11" y2="5" />
      <line x1="15" y1="15" x2="15" y2="2" />
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="5.5" />
      <line x1="12.5" y1="12.5" x2="16" y2="16" />
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="16" height="14" rx="2" />
      <line x1="1" y1="8" x2="17" y2="8" />
      <line x1="5" y1="1" x2="5" y2="5" />
      <line x1="13" y1="1" x2="13" y2="5" />
    </svg>
  ),
  template: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="1" width="14" height="16" rx="2" />
      <line x1="5" y1="5" x2="13" y2="5" />
      <line x1="5" y1="9" x2="13" y2="9" />
      <line x1="5" y1="13" x2="10" y2="13" />
    </svg>
  ),
  box: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 5l7-4 7 4v8l-7 4-7-4V5z" />
      <path d="M2 5l7 4 7-4" />
      <line x1="9" y1="9" x2="9" y2="17" />
    </svg>
  ),
  book: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 2h5c1.1 0 2 .9 2 2v13c0-.55-.45-1-1-1H2V2z" />
      <path d="M16 2h-5c-1.1 0-2 .9-2 2v13c0-.55.45-1 1-1h6V2z" />
    </svg>
  ),
  settings: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="9" r="2.5" />
      <path d="M14.7 11.1a1.2 1.2 0 00.24 1.32l.04.04a1.44 1.44 0 11-2.04 2.04l-.04-.04a1.2 1.2 0 00-1.32-.24 1.2 1.2 0 00-.72 1.08v.12a1.44 1.44 0 11-2.88 0v-.06a1.2 1.2 0 00-.78-1.08 1.2 1.2 0 00-1.32.24l-.04.04a1.44 1.44 0 11-2.04-2.04l.04-.04a1.2 1.2 0 00.24-1.32 1.2 1.2 0 00-1.08-.72H3.44a1.44 1.44 0 110-2.88h.06a1.2 1.2 0 001.08-.78 1.2 1.2 0 00-.24-1.32l-.04-.04A1.44 1.44 0 116.34 3.3l.04.04a1.2 1.2 0 001.32.24h.06a1.2 1.2 0 00.72-1.08V2.44a1.44 1.44 0 112.88 0v.06a1.2 1.2 0 00.72 1.08 1.2 1.2 0 001.32-.24l.04-.04a1.44 1.44 0 112.04 2.04l-.04.04a1.2 1.2 0 00-.24 1.32v.06a1.2 1.2 0 001.08.72h.12a1.44 1.44 0 110 2.88h-.06a1.2 1.2 0 00-1.08.72z" />
    </svg>
  ),
};

export default async function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getOptionalSession();

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <SidebarToggle />

      <aside
        style={{
          width: 260,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          background: "var(--bg-secondary)",
          borderRight: "1px solid var(--border-subtle)",
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 40,
        }}
      >
        <div
          style={{
            padding: "20px 20px 16px",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "var(--gradient-accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 14,
                color: "#fff",
                letterSpacing: "0.5px",
              }}
            >
              SCC
            </div>
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  color: "var(--text-primary)",
                  lineHeight: 1.2,
                }}
              >
                Sales Command
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-tertiary)",
                  lineHeight: 1.3,
                }}
              >
                Center
              </div>
            </div>
          </div>
        </div>

        <nav
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {navSections.map((section) => (
            <div key={section.label}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--text-tertiary)",
                  padding: "0 8px",
                  marginBottom: 6,
                }}
              >
                {section.label}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {section.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 10px",
                      borderRadius: 8,
                      color: "var(--text-secondary)",
                      textDecoration: "none",
                      fontSize: 13,
                      fontWeight: 500,
                      transition: "background 0.15s, color 0.15s",
                    }}
                    onMouseEnter={undefined}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        background: "var(--bg-tertiary)",
                        color: "var(--text-secondary)",
                        flexShrink: 0,
                      }}
                    >
                      {icons[item.icon]}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            padding: "12px",
          }}
        >
          {session?.user && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                marginBottom: 4,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "var(--bg-tertiary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  flexShrink: 0,
                }}
              >
                {session.user.email?.charAt(0).toUpperCase() ?? "U"}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {session.user.email}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-tertiary)",
                  }}
                >
                  {session.workspace?.name ?? "Workspace"}
                </div>
              </div>
            </div>
          )}
          <Link
            href="/settings"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 10px",
              borderRadius: 8,
              color: "var(--text-tertiary)",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 500,
              transition: "background 0.15s, color 0.15s",
            }}
          >
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 28,
                height: 28,
                borderRadius: 6,
                background: "var(--bg-tertiary)",
                flexShrink: 0,
              }}
            >
              {icons.settings}
            </span>
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      <main
        style={{
          flex: 1,
          marginLeft: 260,
          overflowY: "auto",
          minHeight: "100vh",
        }}
      >
        <div style={{ padding: 32 }}>{children}</div>
      </main>
    </div>
  );
}
