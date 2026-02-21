import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function RegisterLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <Container size="sm" padding="default">
        <div className="bg-white rounded-lg shadow-sm p-8 max-w-md mx-auto">
          <Skeleton className="h-10 w-56 mx-auto mb-6" />
          <div className="space-y-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded" />
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
