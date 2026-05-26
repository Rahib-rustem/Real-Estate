import { redirect } from 'next/navigation';

/** Legacy `/agency/[ownerId]` → `/profile/[ownerId]` (behavior unchanged). */
export default async function AgencyOwnerRedirectRoutePage({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}) {
  const { ownerId } = await params;
  redirect(`/profile/${ownerId}`);
}
