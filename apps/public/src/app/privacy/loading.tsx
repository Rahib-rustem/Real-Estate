import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function PrivacyLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="md" padding="default">
        <Skeleton className="h-12 w-56 mb-8" />
        <div className="space-y-4">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      </Container>
    </div>
  );
}
