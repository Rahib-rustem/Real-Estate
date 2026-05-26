import { notFound } from 'next/navigation';
import { OwnerProfile } from '@/shared/components/profiles';
import { generatePersonSchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { getOwnerListings } from '../methods/getOwnerListings';

export default async function ProfileRoutePage({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}) {
  const { ownerId } = await params;
  const { listings, owner, displayName } = await getOwnerListings(ownerId);

  if (!owner) {
    notFound();
  }

  const personSchema = generatePersonSchema({
    id: ownerId,
    name: displayName,
    phone: owner.mobileNumber,
    userType: owner.userType,
    agencyName: owner.agencyName,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Ana səhifə', url: '/' },
    { name: displayName, url: `/profile/${ownerId}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <OwnerProfile owner={owner} listings={listings} displayName={displayName} />
    </>
  );
}
