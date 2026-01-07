import { ListingGrid } from '../../index';

interface ListingGridContainerProps {
  listings: any[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onLoadMore: () => void;
  viewMode?: 'grid' | 'list';
}

export function ListingGridContainer({
  listings,
  loading,
  loadingMore,
  error,
  hasMore,
  currentPage,
  totalPages,
  totalCount,
  onLoadMore,
  viewMode = 'grid',
}: ListingGridContainerProps) {
  return (
    <ListingGrid
      listings={listings}
      loading={loading}
      loadingMore={loadingMore}
      error={error}
      hasMore={hasMore}
      currentPage={currentPage}
      totalPages={totalPages}
      totalCount={totalCount}
      onLoadMore={onLoadMore}
      viewMode={viewMode}
    />
  );
}

