import { Container, Stack } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';
import { Card } from '@/design-system/components/Card';

export default function AgencyDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container size="lg" padding="default">
        <Skeleton className="h-48 rounded-lg mb-6" />
        <Stack direction="horizontal" gap={4} align="center" className="mb-8">
          <Skeleton className="w-20 h-20 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </Stack>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-full" />
              </div>
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}
