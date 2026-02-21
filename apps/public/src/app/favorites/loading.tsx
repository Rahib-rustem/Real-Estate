import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';
import { Card } from '@/design-system/components/Card';

export default function FavoritesLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container size="lg" padding="default">
        <Skeleton className="h-8 w-40 mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-20" />
              </div>
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}
