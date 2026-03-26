import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingType } from '@/lib/apartments-shared';
import { Card, CardBody, Button, RadioGroup } from '@/design-system';
import { Stack } from '@/design-system/layouts';

interface ListingTypeSectionProps {
  onSelect: (type: ListingType) => void;
}

// Selection Card Component
const SelectionCard = ({
  icon,
  title,
  description,
  onClick,
}: {
  icon: string;
  title: string;
  description: string;
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant="outline"
    onClick={onClick}
    className="group p-8 border-2 border-gray-200 rounded-xl hover:border-primary-600 hover:bg-primary-50 transition-all duration-200 text-center h-auto flex flex-col items-center justify-center"
  >
    <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-200">
      {icon}
    </div>
    <div className="font-bold text-xl text-gray-900 group-hover:text-primary-700">
      {title}
    </div>
    <div className="text-sm text-gray-600 mt-2">{description}</div>
  </Button>
);

export function ListingTypeSection({ onSelect }: ListingTypeSectionProps) {
  const { t } = useI18n();
  return (
    <Card variant="elevated" className="shadow-xl">
      <CardBody className="p-8 md:p-10">
        <Stack gap={8}>
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">{t('listings.newListing')}</h2>
            <p className="text-gray-600 mt-2">{t('listings.selectOperationType')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <SelectionCard
              icon="🔑"
              title={t('listings.selling')}
              description={t('listings.sellingProperty')}
              onClick={() => onSelect(ListingType.SALE)}
            />
            <SelectionCard
              icon="🏠"
              title={t('listings.renting')}
              description={t('listings.rentingProperty')}
              onClick={() => onSelect(ListingType.RENT)}
            />
          </div>
        </Stack>
      </CardBody>
    </Card>
  );
}
