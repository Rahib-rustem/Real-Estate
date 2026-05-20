import { ComplexDetailPage } from "./ComplexDetailPage";
import { fetchComplexDetailData } from "../methods/fetchComplexDetailData";

/**
 * Server route view — data fetch lives in the module, not app/.
 */
export default async function ComplexDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { complex, listings } = await fetchComplexDetailData(id);

  return <ComplexDetailPage initialComplex={complex} initialListings={listings} />;
}
