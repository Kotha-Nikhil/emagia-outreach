import AppShell from "@/components/layout/AppShell";
import LeadDiscoveryAgent from "@/components/agents/LeadDiscoveryAgent";

export default function LeadsPage() {
  return (
    <AppShell>
      <div className="page-enter">
        <LeadDiscoveryAgent />
      </div>
    </AppShell>
  );
}
