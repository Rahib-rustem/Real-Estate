import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function AboutLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="lg" padding="default">
        <Skeleton className="h-12 w-64 mb-8" />
        <div className="space-y-4 mb-12">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      </Container>
    </div>
  );
}
