import AppShell from "@/components/layout/AppShell";
import MeetingsPage from "@/components/agents/MeetingsPage";

export default function Meetings() {
  return (
    <AppShell>
      <div className="page-enter">
        <MeetingsPage />
      </div>
    </AppShell>
  );
}
