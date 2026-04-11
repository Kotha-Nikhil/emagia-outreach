import type { CalendlyEvent, CalendlyUser } from "@/lib/api/agents";

/** Build sample meetings with dates relative to “now” (for UI exploration without Calendly). */
export function buildDemoMeetingLists(): { upcoming: CalendlyEvent[]; past: CalendlyEvent[] } {
  const now = Date.now();
  const h = 3600000;
  const d = 86400000;

  const upcoming: CalendlyEvent[] = [
    {
      uri: "scc-demo:meeting:upcoming:intro",
      name: "Intro call — Northwind Traders",
      status: "active",
      start_time: new Date(now + d).toISOString(),
      end_time: new Date(now + d + h).toISOString(),
      event_type: "demo",
      location: "https://meet.google.com/demo-sample-link",
      invitee_name: "Alex Rivera",
      invitee_email: "alex.rivera@example.com",
      invitee_company: "Northwind Traders",
      created_at: new Date(now - d).toISOString(),
    },
    {
      uri: "scc-demo:meeting:upcoming:demo",
      name: "Product demo — Contoso Ltd",
      status: "active",
      start_time: new Date(now + 2 * d + 2 * h).toISOString(),
      end_time: new Date(now + 2 * d + 3 * h).toISOString(),
      event_type: "demo",
      invitee_name: "Jordan Lee",
      invitee_email: "jordan@contoso.example",
      invitee_company: "Contoso Ltd",
      created_at: new Date(now - 2 * d).toISOString(),
    },
  ];

  const past: CalendlyEvent[] = [
    {
      uri: "scc-demo:meeting:past:discovery",
      name: "Discovery — Fabrikam Inc",
      status: "active",
      start_time: new Date(now - 3 * d).toISOString(),
      end_time: new Date(now - 3 * d + h).toISOString(),
      event_type: "demo",
      location: "https://zoom.us/demo-sample",
      invitee_name: "Sam Taylor",
      invitee_email: "sam@fabrikam.example",
      invitee_company: "Fabrikam Inc",
      created_at: new Date(now - 5 * d).toISOString(),
    },
  ];

  return { upcoming, past };
}

export function demoCalendlyUser(): CalendlyUser {
  return {
    uri: "scc-demo:user",
    name: "Demo workspace (sample)",
    email: "demo@sales-command-center.local",
    scheduling_url: "https://calendly.com/",
    timezone: "UTC",
  };
}
