import { Container } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';
import { Card } from '@/design-system/components/Card';

export default function ComplexDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container size="lg" padding="default">
        <Skeleton className="h-4 w-48 mb-6" />
        <Skeleton className="h-8 w-64 mb-6" />
        <Card className="mb-8 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
            <Skeleton className="lg:col-span-2 h-[500px] rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-[240px] rounded-lg" />
              <Skeleton className="h-[240px] rounded-lg" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 rounded-lg" />
            <Skeleton className="h-48 rounded-lg" />
          </div>
          <Skeleton className="h-80 rounded-lg" />
        </div>
      </Container>
    </div>
  );
}
