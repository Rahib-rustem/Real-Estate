import { buildComplexStructuredData } from '../methods/buildComplexStructuredData';
import { JsonLd } from './ui/JsonLd';

export default async function ComplexDetailPageShell({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const structuredData = await buildComplexStructuredData(id);

  return (
    <>
      {structuredData && (
        <>
          <JsonLd data={structuredData.complex} />
          <JsonLd data={structuredData.breadcrumb} />
        </>
      )}
      {children}
    </>
  );
}
