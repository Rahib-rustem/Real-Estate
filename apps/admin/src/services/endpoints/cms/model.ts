// Paginated response type used by CMS endpoints
export interface CMSPaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// CMS Pages filters
export interface CMSPagesFilters {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

// Banners filters
export interface BannersFilters {
  page?: number;
  limit?: number;
  status?: string;
  position?: string;
}

// Email Templates filters
export interface EmailTemplatesFilters {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}

// SMS Templates filters
export interface SMSTemplatesFilters {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}
