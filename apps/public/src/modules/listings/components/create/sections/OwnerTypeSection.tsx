import { useI18n } from '@/shared/contexts/I18nContext';
import type { OwnerType } from '../../../types';
import { Card, CardBody, Button } from '@/design-system';
import { Stack } from '@/design-system/layouts';

interface OwnerTypeSectionProps {
  onBack: () => void;
  onSelect: (type: OwnerType) => void;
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

export function OwnerTypeSection({ onBack, onSelect }: OwnerTypeSectionProps) {
  const { t } = useI18n();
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
            <h2 className="text-3xl font-bold text-gray-900">{t('listings.listingOwner')}</h2>
            <p className="text-gray-600 mt-2">{t('listings.ownerQuestion')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <SelectionCard
              icon="👤"
              title={t('listings.listingOwner')}
              description={t('listings.iAmOwner')}
              onClick={() => onSelect('owner')}
            />
            <SelectionCard
              icon="🤝"
              title={t('listings.iAmAgent')}
              description={t('listings.iAmAgent')}
              onClick={() => onSelect('agent')}
            />
          </div>
        </Stack>
      </CardBody>
    </Card>
  );
}
