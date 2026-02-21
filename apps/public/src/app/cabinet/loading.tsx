import { Container, Stack } from '@/design-system/layouts';
import { Skeleton } from '@/design-system/components/Loading';
import { Card } from '@/design-system/components/Card';

export default function CabinetLoading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Container size="lg" padding="default" className="py-8">
        <Stack direction="horizontal" gap={2} className="mb-8">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-28 rounded-lg" />
          ))}
        </Stack>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-16" />
            </Card>
          ))}
        </div>
        <Card className="p-6">
          <Stack gap={4}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 rounded" />
            ))}
          </Stack>
        </Card>
      </Container>
    </div>
  );
}
