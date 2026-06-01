

export interface TaxonomyItem {
  id: string;
  name: string;
  key: string;
  status: 'active' | 'inactive';
  type?: 'amenities' | 'features';
}
