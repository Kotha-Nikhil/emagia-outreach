import AppShell from "@/components/layout/AppShell";
import EmailAgent from "@/components/agents/EmailAgent";

export default function EmailPage() {
  return (
    <AppShell>
      <div className="page-enter">
        <EmailAgent />
      </div>
    </AppShell>
  );
}
