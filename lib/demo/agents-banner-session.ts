/** Session-only: user dismissed the “agents API offline” hint on Email / LinkedIn. */
export const AGENTS_BANNER_DISMISSED_KEY = "scc-agents-banner-dismissed";

export function isAgentsBannerDismissedThisSession(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(AGENTS_BANNER_DISMISSED_KEY) === "1";
}

export function dismissAgentsBannerThisSession(): void {
  sessionStorage.setItem(AGENTS_BANNER_DISMISSED_KEY, "1");
}

export function clearAgentsBannerDismissed(): void {
  sessionStorage.removeItem(AGENTS_BANNER_DISMISSED_KEY);
}
