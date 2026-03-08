import { useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { PageHeader, Tabs } from '@/shared/components';
import {
  TransactionsList,
  TransactionsAnalytics,
  RefundsManagement,
  DisputesManagement,
  PersonalAccountTransactions,
  PaymentIntentsTab,
  WebhookLogsTab,
} from '@/modules/transactions/components';

type TabType = 'list' | 'analytics' | 'refunds' | 'disputes' | 'personal_account' | 'payment_intents' | 'webhooks';

export function TransactionsView() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('list');

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.transactions')}
        description={t('admin.transactionsDescription')}
      />

      <Tabs
        tabs={[
          { id: 'list', label: t('admin.transactionsTab') },
          { id: 'analytics', label: t('admin.analyticsTab') },
          { id: 'refunds', label: t('admin.refundsTab') },
          { id: 'disputes', label: t('admin.disputesTab') },
          { id: 'personal_account', label: t('admin.personalAccount') },
          { id: 'payment_intents', label: t('admin.paymentIntents') },
          { id: 'webhooks', label: t('admin.webhookLogs') },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as TabType)}
      />

      {activeTab === 'list' && <TransactionsList />}
      {activeTab === 'analytics' && <TransactionsAnalytics />}
      {activeTab === 'refunds' && <RefundsManagement />}
      {activeTab === 'disputes' && <DisputesManagement />}
      {activeTab === 'personal_account' && <PersonalAccountTransactions />}
      {activeTab === 'payment_intents' && <PaymentIntentsTab />}
      {activeTab === 'webhooks' && <WebhookLogsTab />}
    </div>
  );
}
