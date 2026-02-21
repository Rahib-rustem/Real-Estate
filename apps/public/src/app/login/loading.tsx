import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function LoginLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <Container size="sm" padding="default">
        <div className="bg-white rounded-lg shadow-sm p-8 max-w-md mx-auto">
          <Skeleton className="h-10 w-48 mx-auto mb-6" />
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded" />
            <Skeleton className="h-12 w-full rounded" />
            <Skeleton className="h-12 w-full rounded" />
          </div>
        </div>
      </Container>
    </div>
  );
}
