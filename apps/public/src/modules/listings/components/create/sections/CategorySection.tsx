import { PropertyCategory } from '@/lib/apartments-shared';
import { Card, CardBody, Button } from '@/design-system';
import { Stack, Grid } from '@/design-system/layouts';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CategorySectionProps {
  onBack: () => void;
  onSelect: (category: PropertyCategory, displayKey: string) => void;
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
  const { t } = useI18n();
  const categories = [
    { icon: '🏗️', labelKey: 'filter.newConstruction', category: PropertyCategory.NEW_CONSTRUCTION, displayKey: 'new_construction' },
    { icon: '🏢', labelKey: 'filter.oldConstruction', category: PropertyCategory.APARTMENTS, displayKey: 'old_construction' },
    { icon: '🏡', labelKey: 'filter.houseGarden', category: PropertyCategory.HOUSES, displayKey: 'house_garden' },
    { icon: '🏢', labelKey: 'filter.office', category: PropertyCategory.COMMERCIAL, displayKey: 'office' },
    { icon: '🚗', labelKey: 'filter.garage', category: PropertyCategory.COMMERCIAL, displayKey: 'garage' },
    { icon: '🏬', labelKey: 'filter.object', category: PropertyCategory.COMMERCIAL, displayKey: 'object' },
    { icon: '🌾', labelKey: 'filter.land', category: PropertyCategory.LAND, displayKey: 'land' },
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
            ← {t('common.back')}
          </Button>

          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              {t('filter.selectPropertyType')}
            </h2>
            <p className="text-gray-600 mt-2">
              {t('listings.selectPropertyCategoryHint')}
            </p>
          </div>

          <Grid cols={3} gap={4}>
            {categories.map((cat) => (
              <CategoryOption
                key={cat.displayKey}
                icon={cat.icon}
                label={t(cat.labelKey)}
                onClick={() => onSelect(cat.category, cat.displayKey)}
              />
            ))}
          </Grid>
        </Stack>
      </CardBody>
    </Card>
  );
}
