import AppShell from "@/components/layout/AppShell";
import { SettingsNav } from "@/components/settings/SettingsNav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="page-enter flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">Manage products, templates, knowledge base, and model configuration</p>
        </div>
        <SettingsNav />
        <div className="min-w-0">{children}</div>
      </div>
    </AppShell>
  );
}
