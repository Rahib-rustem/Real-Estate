export interface CMSPage {
  id: string;
  slug: string;
  title: string; // Backend uses single title field
  titleAz?: string; // Frontend may use multi-language
  titleEn?: string;
  titleRu?: string;
  content: string; // Backend uses single content field
  contentAz?: string; // Frontend may use multi-language
  contentEn?: string;
  contentRu?: string;
  excerpt?: string;
  status: 'published' | 'draft' | 'PUBLISHED' | 'DRAFT';
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  featuredImage?: string;
  isFeatured?: boolean;
  viewCount?: number;
  views?: number; // Legacy field
  isPublished?: boolean; // Computed field
  createdById?: string;
  authorId?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Banner {
  id: string;
  titleAz: string;
  titleEn?: string;
  titleRu?: string;
  imageUrl: string;
  linkUrl?: string;
  position: string;
  startDate?: string;
  endDate?: string;
  status: 'active' | 'inactive' | 'scheduled';
  clicks: number;
  impressions: number;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  type: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
  variables: string[];
  isActive: boolean;
  usageCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface SMSTemplate {
  id: string;
  name: string;
  type: string;
  message: string;
  variables: string[];
  isActive: boolean;
  usageCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}
