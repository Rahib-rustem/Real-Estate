import { Suspense } from 'react';
import { ListingDetailContent } from '../components/detail/ListingDetailContent';
import { ListingDetailLoading } from '../components/detail/ListingDetailLoading';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ListingDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<ListingDetailLoading />}>
      <ListingDetailContent id={id} />
    </Suspense>
  );
}
