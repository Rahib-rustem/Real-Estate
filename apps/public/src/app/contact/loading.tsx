import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';

export default function ContactLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="lg" padding="default">
        <div className="text-center mb-12">
          <Skeleton className="h-12 w-64 mx-auto mb-4" />
          <Skeleton className="h-5 w-96 mx-auto" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="bg-white rounded-lg shadow-sm p-8">
            <Skeleton className="h-8 w-40 mb-6" />
            <div className="space-y-6">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded" />
              ))}
              <Skeleton className="h-32 w-full rounded" />
              <Skeleton className="h-12 w-24 rounded" />
            </div>
          </div>
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <Skeleton className="h-8 w-48 mb-6" />
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-16 rounded" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
