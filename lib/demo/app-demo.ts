/**
 * App-wide demo / sample data for walkthroughs without real integrations.
 *
 * Enable: NEXT_PUBLIC_APP_DEMO=true
 * Disable in development: NEXT_PUBLIC_APP_DEMO=false
 * In development, demo overlays default ON (same pattern as meetings sample CTA).
 */
export function isAppDemoEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_APP_DEMO === "true" ||
    (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_APP_DEMO !== "false")
  );
}
