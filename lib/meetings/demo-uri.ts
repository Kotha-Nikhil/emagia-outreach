/** Calendly URI prefix for in-app sample meetings (no Calendly API). */
export function isSandboxDemoMeetingUri(uri: string): boolean {
  return uri.startsWith("scc-demo:");
}
