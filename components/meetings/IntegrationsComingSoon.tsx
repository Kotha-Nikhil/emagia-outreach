import { Card } from "@/components/ui/Card";
import { Video } from "lucide-react";

export function IntegrationsComingSoon() {
  return (
    <Card hover={false} className="!p-4 border-dashed border-[var(--border-default)] bg-[var(--bg-input)]/40">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--card-purple-light)] flex items-center justify-center shrink-0">
          <Video size={18} className="text-[var(--card-purple)]" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recording integrations (coming soon)</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-1 leading-relaxed">
            Zoom and Google Meet webhooks for automatic transcripts are on the roadmap. For now, paste transcript text below the live notes field, or rely on notes alone—your workspace teammates still see everything you save here.
          </p>
        </div>
      </div>
    </Card>
  );
}
