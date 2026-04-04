import AppShell from "@/components/layout/AppShell";
import { SettingsNav } from "@/components/settings/SettingsNav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div style={{ display: "flex", gap: 32 }}>
        <SettingsNav />
        <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      </div>
    </AppShell>
  );
}
