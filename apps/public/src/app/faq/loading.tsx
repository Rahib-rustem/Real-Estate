import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function FaqLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="md" padding="default">
        <Skeleton className="h-12 w-48 mb-8" />
        <div className="space-y-4">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="border border-gray-200 rounded-lg p-4">
              <Skeleton className="h-5 w-3/4 mb-3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3 mt-2" />
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
