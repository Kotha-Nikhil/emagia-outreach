import AppShell from "@/components/layout/AppShell";
import { DashboardContent } from "@/components/dashboard/DashboardContent";

export default function DashboardPage() {
  return (
    <AppShell>
      <div className="page-enter">
        <DashboardContent />
      </div>
    </AppShell>
  );
}
