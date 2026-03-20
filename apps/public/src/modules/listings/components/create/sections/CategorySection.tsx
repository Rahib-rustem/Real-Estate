import { PropertyCategory } from '@/lib/apartments-shared';
import { Card, CardBody, Button } from '@/design-system';
import { Stack, Grid } from '@/design-system/layouts';

interface CategorySectionProps {
  onBack: () => void;
  onSelect: (category: PropertyCategory, displayName: string) => void;
}

// Category Option Component
const CategoryOption = ({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant="outline"
    onClick={onClick}
    className="group p-6 border-2 border-gray-200 rounded-xl hover:border-primary-600 hover:bg-primary-50 transition-all duration-200 text-center h-auto flex flex-col items-center justify-center"
  >
    <div className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-200">
      {icon}
    </div>
    <div className="font-semibold text-gray-900 group-hover:text-primary-700">
      {label}
    </div>
  </Button>
);

export function CategorySection({ onBack, onSelect }: CategorySectionProps) {
  const categories = [
    { icon: '🏗️', label: 'Yeni tikili', category: PropertyCategory.NEW_CONSTRUCTION },
    { icon: '🏢', label: 'Köhnə tikili', category: PropertyCategory.APARTMENTS },
    { icon: '🏡', label: 'Həyət evi/Bağ evi', category: PropertyCategory.HOUSES },
    { icon: '🏢', label: 'Ofis', category: PropertyCategory.COMMERCIAL, displayName: 'Ofis' },
    { icon: '🚗', label: 'Qaraj', category: PropertyCategory.COMMERCIAL, displayName: 'Qaraj' },
    { icon: '🏬', label: 'Obyekt', category: PropertyCategory.COMMERCIAL, displayName: 'Obyekt' },
    { icon: '🌾', label: 'Torpaq', category: PropertyCategory.LAND },
  ];

  return (
    <Card variant="elevated" className="shadow-xl">
      <CardBody className="p-8 md:p-10">
        <Stack gap={8}>
          <Button
            variant="ghost"
            onClick={onBack}
            className="self-start"
          >
            ← Geri
          </Button>

          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              Əmlakın növünü seçin
            </h2>
            <p className="text-gray-600 mt-2">
              Yerləşdirmək istədiyiniz əmlak növünü seçin
            </p>
          </div>

          <Grid cols={3} gap={4}>
            {categories.map((cat) => (
              <CategoryOption
                key={cat.displayName || cat.label}
                icon={cat.icon}
                label={cat.label}
                onClick={() => onSelect(cat.category, cat.displayName || cat.label)}
              />
            ))}
          </Grid>
        </Stack>
      </CardBody>
    </Card>
  );
}
