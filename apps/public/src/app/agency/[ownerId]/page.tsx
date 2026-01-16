import { redirect } from 'next/navigation';

// Redirect old /agency/[ownerId] route to new /profile/[ownerId] route
export default async function AgencyPage({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}) {
  const { ownerId } = await params;
  redirect(`/profile/${ownerId}`);
}

