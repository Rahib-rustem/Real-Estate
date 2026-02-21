import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';
import { Card } from '@/design-system/components/Card';

export default function PackagesLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="lg" padding="default">
        <Skeleton className="h-12 w-64 mb-4" />
        <Skeleton className="h-5 w-96 mb-12" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-8 w-32 mb-4" />
              <Skeleton className="h-10 w-20 mb-6" />
              <div className="space-y-3 mb-6">
                {[0, 1, 2, 3].map((j) => (
                  <Skeleton key={j} className="h-4 w-full" />
                ))}
              </div>
              <Skeleton className="h-12 w-full rounded" />
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}
