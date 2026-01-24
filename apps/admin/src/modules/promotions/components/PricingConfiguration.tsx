import { useState, useEffect } from 'react';
import { getPromotionPricing, updatePromotionPricing, PromotionPricing } from '../../../lib/api';
import { LanguageTabs, LanguageInputField, Language } from '../../../shared/components/LanguageTabs';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Card, Skeleton, Input, EditIcon, SaveIcon, CancelIcon } from '../../../shared/components';

export function PricingConfiguration() {
  const { t } = useI18n();
  const [pricing, setPricing] = useState<PromotionPricing[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingType, setEditingType] = useState<string | null>(null);
  const [editedPricing, setEditedPricing] = useState<Partial<PromotionPricing>>({});
  const [activeLanguage, setActiveLanguage] = useState<Language>('az');

  useEffect(() => {
    fetchPricing();
  }, []);

  const fetchPricing = async () => {
    try {
      setLoading(true);
      const data = await getPromotionPricing();
      setPricing(data);
    } catch (error) {
      console.error('Error fetching pricing:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (pricingItem: PromotionPricing) => {
    setEditingType(pricingItem.type);
    setEditedPricing(pricingItem);
  };

  const handleSave = async () => {
    if (!editingType) return;

    try {
      await updatePromotionPricing(editingType, editedPricing);
      setEditingType(null);
      setEditedPricing({});
      fetchPricing();
    } catch (error) {
      console.error('Error updating pricing:', error);
      alert(t('admin.failedToUpdatePricing'));
    }
  };

  const handleCancel = () => {
    setEditingType(null);
    setEditedPricing({});
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rectangular" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pricing.map((item) => (
        <Card key={item.type} padding="md">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{item.type.replace('_', ' ')}</h3>
            {editingType === item.type ? (
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<SaveIcon className="w-4 h-4" />}
                  onClick={handleSave}
                >
                  {t('common.save')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<CancelIcon className="w-4 h-4" />}
                  onClick={handleCancel}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                icon={<EditIcon className="w-4 h-4" />}
                onClick={() => handleEdit(item)}
              >
                {t('common.edit')}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label={t('admin.priceAZN')}
              type="number"
              value={editingType === item.type ? editedPricing.price?.toString() || '' : item.price.toString()}
              onChange={(e) =>
                setEditedPricing({ ...editedPricing, price: parseFloat(e.target.value) })
              }
              disabled={editingType !== item.type}
            />
            <Input
              label={t('admin.durationDays')}
              type="number"
              value={editingType === item.type ? editedPricing.durationDays?.toString() || '' : item.durationDays.toString()}
              onChange={(e) =>
                setEditedPricing({ ...editedPricing, durationDays: parseInt(e.target.value) })
              }
              disabled={editingType !== item.type}
            />
          </div>

          {editingType === item.type && (
            <>
              {/* Name with Language Tabs */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <label className="block text-sm font-semibold text-gray-700 mb-3">{t('common.name')}</label>
                <LanguageTabs
                  activeLanguage={activeLanguage}
                  onLanguageChange={setActiveLanguage}
                  hasContent={(lang) => {
                    if (lang === 'az') return !!(editedPricing.nameAz || item.nameAz);
                    if (lang === 'ru') return !!(editedPricing.nameRu || item.nameRu);
                    if (lang === 'en') return !!(editedPricing.name || item.name);
                    return false;
                  }}
                  accentColor="purple"
                />
                <LanguageInputField
                  label=""
                  activeLanguage={activeLanguage}
                  values={{
                    az: editedPricing.nameAz || item.nameAz || '',
                    ru: editedPricing.nameRu || item.nameRu || '',
                    en: editedPricing.name || item.name || '',
                  }}
                  onChange={(lang, value) => {
                    if (lang === 'az') setEditedPricing({ ...editedPricing, nameAz: value });
                    if (lang === 'ru') setEditedPricing({ ...editedPricing, nameRu: value });
                    if (lang === 'en') setEditedPricing({ ...editedPricing, name: value });
                  }}
                  placeholder={{
                    az: 'Promosyon adı (Azərbaycan dilində)',
                    ru: 'Название промо (на русском)',
                    en: 'Promotion name (in English)',
                  }}
                />
              </div>

              {/* Description with Language Tabs */}
              <div className="mt-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">{t('common.description')}</label>
                <LanguageTabs
                  activeLanguage={activeLanguage}
                  onLanguageChange={setActiveLanguage}
                  hasContent={(lang) => {
                    if (lang === 'az') return !!(editedPricing.descriptionAz || item.descriptionAz);
                    if (lang === 'ru') return !!(editedPricing.descriptionRu || item.descriptionRu);
                    if (lang === 'en') return !!(editedPricing.description || item.description);
                    return false;
                  }}
                  accentColor="indigo"
                />
                <LanguageInputField
                  label=""
                  activeLanguage={activeLanguage}
                  values={{
                    az: editedPricing.descriptionAz || item.descriptionAz || '',
                    ru: editedPricing.descriptionRu || item.descriptionRu || '',
                    en: editedPricing.description || item.description || '',
                  }}
                  onChange={(lang, value) => {
                    if (lang === 'az') setEditedPricing({ ...editedPricing, descriptionAz: value });
                    if (lang === 'ru') setEditedPricing({ ...editedPricing, descriptionRu: value });
                    if (lang === 'en') setEditedPricing({ ...editedPricing, description: value });
                  }}
                  type="textarea"
                  rows={3}
                  placeholder={{
                    az: 'Promosyon təsviri (Azərbaycan dilində)',
                    ru: 'Описание промо (на русском)',
                    en: 'Promotion description (in English)',
                  }}
                />
              </div>
            </>
          )}

          {editingType !== item.type && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('common.name')}</label>
                  <p className="text-sm text-gray-900">{item.nameAz || item.name}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{t('common.description')}</label>
                  <p className="text-sm text-gray-900">{item.descriptionAz || item.description}</p>
                </div>
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
