import { JsonLd } from '@/shared/components/ui/JsonLd';
import AgencyView from '../views/AgencyView';
import { fetchAgencyDetailData } from '../methods/fetchAgencyDetailData';

export default async function AgencyDetailPageShell({
  agencyId,
}: {
  agencyId: string;
}) {
  const { agency, listings, structuredData } = await fetchAgencyDetailData(agencyId);

  return (
    <>
      {structuredData && (
        <>
          <JsonLd data={structuredData.agency as Record<string, unknown>} />
          <JsonLd data={structuredData.breadcrumb as Record<string, unknown>} />
        </>
      )}
      <AgencyView initialAgency={agency} initialListings={listings} />
    </>
  );
}
