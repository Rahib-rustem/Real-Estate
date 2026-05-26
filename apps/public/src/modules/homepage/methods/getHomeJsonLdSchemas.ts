import {
  generateWebSiteSchema,
  generateOrganizationSchema,
} from '@/shared/utils/structured-data';

export function getHomeJsonLdSchemas() {
  return {
    websiteSchema: generateWebSiteSchema('az'),
    organizationSchema: generateOrganizationSchema(),
  };
}
