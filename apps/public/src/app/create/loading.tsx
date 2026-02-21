import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function CreateLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container size="lg" padding="default">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
          <Skeleton className="h-8 w-32" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 rounded" />
            ))}
          </div>
          <Skeleton className="h-40 rounded" />
          <Skeleton className="h-12 w-32 rounded" />
        </div>
      </Container>
    </div>
  );
}
