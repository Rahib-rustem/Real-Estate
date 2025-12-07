import { redirect } from 'next/navigation';

// Redirect old /agency/[ownerId] route to new /profile/[ownerId] route
export default async function AgencyPage({
  params,
}: {
  params: { ownerId: string };
}) {
  redirect(`/profile/${params.ownerId}`);
}

