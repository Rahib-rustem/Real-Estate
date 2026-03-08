import { useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { PageHeader, Tabs } from '@/shared/components';
import { ActivePromotions, PromotionAnalyticsTab, PricingConfiguration, FeaturedManagement, RefundHistory } from '@/modules/promotions/components';

type TabType = 'active' | 'analytics' | 'pricing' | 'featured' | 'refunds';

export function PromotionsView() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('active');

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.promotions')}
        description={t('admin.promotionsDescription')}
      />

      {/* Tab Navigation */}
      <Tabs
        tabs={[
          { id: 'active', label: t('admin.activePromotionsTab') },
          { id: 'analytics', label: t('admin.analyticsTab') },
          { id: 'pricing', label: t('admin.pricingConfigurationTab') },
          { id: 'featured', label: t('admin.featuredManagementTab') },
          { id: 'refunds', label: 'Geri qaytarmalar' },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as TabType)}
      />

      {/* Tab Content */}
      {activeTab === 'active' && <ActivePromotions />}
      {activeTab === 'analytics' && <PromotionAnalyticsTab />}
      {activeTab === 'pricing' && <PricingConfiguration />}
      {activeTab === 'featured' && <FeaturedManagement />}
      {activeTab === 'refunds' && <RefundHistory />}
    </div>
  );
}
