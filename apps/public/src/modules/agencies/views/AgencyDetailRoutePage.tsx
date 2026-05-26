import AgencyDetailPageShell from '../components/AgencyDetailPageShell';

export default async function AgencyDetailRoutePage({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}) {
  const { agencyId } = await params;
  return <AgencyDetailPageShell agencyId={agencyId} />;
}
