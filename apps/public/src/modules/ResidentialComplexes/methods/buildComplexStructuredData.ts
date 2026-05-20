import { getResidentialComplex } from '@/shared/libs/api';
import {
  generateBreadcrumbSchema,
  generateResidentialComplexSchema,
} from '@/shared/utils/structured-data';

export interface ComplexStructuredData {
  complex: ReturnType<typeof generateResidentialComplexSchema>;
  breadcrumb: ReturnType<typeof generateBreadcrumbSchema>;
}

export async function buildComplexStructuredData(
  id: string,
): Promise<ComplexStructuredData | null> {
  try {
    const complex = await getResidentialComplex(id);
    return {
      complex: generateResidentialComplexSchema(complex),
      breadcrumb: generateBreadcrumbSchema([
        { name: 'Ana səhifə', url: '/' },
        { name: 'Yaşayış kompleksləri', url: '/complexes' },
        { name: complex.nameAz || complex.name, url: `/complexes/${id}` },
      ]),
    };
  } catch {
    return null;
  }
}
