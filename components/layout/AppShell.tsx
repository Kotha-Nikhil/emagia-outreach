import { getOptionalSession } from "@/lib/auth/guards";
import { AppShellClient } from "./AppShellClient";

export default async function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getOptionalSession();

  return (
    <AppShellClient
      userEmail={session?.user?.email ?? null}
      workspaceName={session?.workspace?.name ?? "Workspace"}
    >
      {children}
    </AppShellClient>
  );
}
