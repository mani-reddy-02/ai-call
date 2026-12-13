import { WorkspaceConsole } from "@/components/app/WorkspaceConsole";

export default async function AppPage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string }>;
}) {
  const params = await searchParams;
  return <WorkspaceConsole initialAgentId={params.agent} />;
}
