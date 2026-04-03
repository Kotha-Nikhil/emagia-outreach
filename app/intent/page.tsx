import AppShell from "@/components/layout/AppShell";
import IntentSignalsAgent from "@/components/agents/IntentSignalsAgent";

export default function IntentPage() {
  return (
    <AppShell>
      <div className="page-enter">
        <IntentSignalsAgent />
      </div>
    </AppShell>
  );
}
