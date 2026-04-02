import AppShell from "@/components/layout/AppShell";
import LinkedInAgent from "@/components/agents/LinkedInAgent";

export default function LinkedInPage() {
  return (
    <AppShell>
      <div className="page-enter">
        <LinkedInAgent />
      </div>
    </AppShell>
  );
}
