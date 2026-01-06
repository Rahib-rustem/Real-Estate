import { useState, useEffect } from 'react';
import {
  getAllPromotions,
  getPromotionAnalytics,
  getPromotionPricing,
  updatePromotionPricing,
  deactivatePromotion,
  PromotionWithListing,
  PromotionAnalytics,
  PromotionPricing,
} from '../lib/api';
import { LanguageTabs, LanguageInputField, Language } from '../components/LanguageTabs';
import { useI18n } from '../contexts/I18nContext';

type TabType = 'active' | 'analytics' | 'pricing' | 'featured';

export function Promotions() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('active');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('admin.promotions')}</h1>
          <p className="text-gray-500 mt-1">{t('admin.promotionsDescription')}</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('active')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'active'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.activePromotionsTab')}
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'analytics'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.analyticsTab')}
          </button>
          <button
            onClick={() => setActiveTab('pricing')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'pricing'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.pricingConfigurationTab')}
          </button>
          <button
            onClick={() => setActiveTab('featured')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'featured'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.featuredManagementTab')}
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'active' && <ActivePromotions />}
      {activeTab === 'analytics' && <PromotionAnalyticsTab />}
      {activeTab === 'pricing' && <PricingConfiguration />}
      {activeTab === 'featured' && <FeaturedManagement />}
    </div>
  );
}

// Active Promotions Tab
function ActivePromotions() {
  const { t } = useI18n();
  const [promotions, setPromotions] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    type: '',
  });

  useEffect(() => {
    fetchPromotions();
  }, [page, filters]);

  const fetchPromotions = async () => {
    try {
      setLoading(true);
      const response = await getAllPromotions({
        page,
        limit: 20,
        ...filters,
      });
      setPromotions(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error fetching promotions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      ACTIVE: 'bg-green-100 text-green-800',
      EXPIRED: 'bg-gray-100 text-gray-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800'}`}>
        {status}
      </span>
    );
  };

  const getTypeBadge = (type: string) => {
    const typeStyles = {
      HIGHLIGHT: 'bg-yellow-100 text-yellow-800',
      FEATURED: 'bg-purple-100 text-purple-800',
      TOP_PLACEMENT: 'bg-blue-100 text-blue-800',
    };

    const typeLabels = {
      HIGHLIGHT: t('admin.highlight'),
      FEATURED: t('admin.featured'),
      TOP_PLACEMENT: t('admin.topPlacement'),
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${typeStyles[type as keyof typeof typeStyles] || 'bg-gray-100 text-gray-800'}`}>
        {typeLabels[type as keyof typeof typeLabels] || type}
      </span>
    );
  };

  const handleDeactivate = async (promotionId: string) => {
    if (!confirm(t('admin.confirmDeactivatePromotion'))) {
      return;
    }

    try {
      await deactivatePromotion(promotionId);
      fetchPromotions();
    } catch (error) {
      console.error('Error deactivating promotion:', error);
      alert(t('admin.failedToDeactivatePromotion'));
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.status')}</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('admin.allStatuses')}</option>
              <option value="ACTIVE">{t('admin.active')}</option>
              <option value="EXPIRED">{t('admin.expired')}</option>
              <option value="CANCELLED">{t('admin.cancelled')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.type')}</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('admin.allTypes')}</option>
              <option value="HIGHLIGHT">{t('admin.highlight')}</option>
              <option value="FEATURED">{t('admin.featured')}</option>
              <option value="TOP_PLACEMENT">{t('admin.topPlacement')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Promotions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">{t('admin.loadingPromotions')}</div>
        ) : promotions.length === 0 ? (
          <div className="p-8 text-center text-gray-500">{t('admin.noPromotionsFound')}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.listing')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.user')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.type')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.dates')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.price')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.stats')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {promotions.map((promotion) => (
                    <tr key={promotion.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="font-medium">{promotion.listing?.title || t('admin.nA')}</div>
                        <div className="text-xs text-gray-500">{promotion.listing?.price} AZN</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {promotion.listing?.owner?.profileData?.firstName || t('admin.nA')}
                        <div className="text-xs text-gray-500">
                          {promotion.listing?.owner?.mobileNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getTypeBadge(promotion.type)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div>{formatDate(promotion.startAt)}</div>
                        <div className="text-xs text-gray-500">{t('common.to')} {formatDate(promotion.endAt)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {promotion.meta?.budget || 0} AZN
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(promotion.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>👁️ {promotion.meta?.impressions || 0} {t('admin.impressions')}</div>
                        <div>👆 {promotion.meta?.clicks || 0} {t('admin.clicks')}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <a
                            href={`/listings/${promotion.listingId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {t('common.view')}
                          </a>
                          {promotion.status === 'ACTIVE' && (
                            <button
                              onClick={() => handleDeactivate(promotion.id)}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              {t('admin.deactivate')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
              <div className="text-sm text-gray-700">
                {t('common.showing')} <span className="font-medium">{(page - 1) * 20 + 1}</span> {t('common.to')}{' '}
                <span className="font-medium">{Math.min(page * 20, total)}</span> {t('common.of')}{' '}
                <span className="font-medium">{total}</span> {t('common.results')}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.previous')}
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.next')}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Analytics Tab
function PromotionAnalyticsTab() {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<PromotionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await getPromotionAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">{t('admin.loadingAnalytics')}</div>;
  }

  if (!analytics) {
    return <div className="p-8 text-center text-gray-500">{t('admin.noAnalyticsData')}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title={t('admin.totalPromotions')}
          value={analytics.totalPromotions.toString()}
          icon="📊"
          color="blue"
        />
        <StatCard
          title={t('admin.activeNow')}
          value={analytics.activePromotions.toString()}
          icon="✅"
          color="green"
        />
        <StatCard
          title={t('admin.totalRevenue')}
          value={`${analytics.totalRevenue.toFixed(2)} AZN`}
          icon="💰"
          color="purple"
        />
        <StatCard
          title={t('admin.renewalRate')}
          value={`${(analytics.renewalRate * 100).toFixed(1)}%`}
          icon="🔄"
          color="yellow"
        />
      </div>

      {/* Revenue by Type */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.promotionsByType')}</h3>
        <div className="space-y-4">
          {Object.entries(analytics.byType).map(([type, data]) => (
            <div key={type} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <div className="font-medium text-gray-900">{type.replace('_', ' ')}</div>
                <div className="text-sm text-gray-500">{data.count} {t('admin.promotions')}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-gray-900">{data.revenue.toFixed(2)} AZN</div>
                <div className="text-xs text-gray-500">{t('admin.revenue')}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Revenue Trend Chart Placeholder */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.revenueTrend')}</h3>
        <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">📈</div>
            <div>{t('admin.chartVisualizationComingSoon')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: string;
  color: string;
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`text-3xl p-3 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

// Pricing Configuration Tab
function PricingConfiguration() {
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
    return <div className="p-8 text-center text-gray-500">{t('admin.loadingPricing')}</div>;
  }

  return (
    <div className="space-y-4">
      {pricing.map((item) => (
        <div key={item.type} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{item.type.replace('_', ' ')}</h3>
            {editingType === item.type ? (
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  {t('admin.save')}
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleEdit(item)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {t('admin.edit')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.priceAZN')}</label>
              <input
                type="number"
                value={editingType === item.type ? editedPricing.price : item.price}
                onChange={(e) =>
                  setEditedPricing({ ...editedPricing, price: parseFloat(e.target.value) })
                }
                disabled={editingType !== item.type}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.durationDays')}</label>
              <input
                type="number"
                value={editingType === item.type ? editedPricing.durationDays : item.durationDays}
                onChange={(e) =>
                  setEditedPricing({ ...editedPricing, durationDays: parseInt(e.target.value) })
                }
                disabled={editingType !== item.type}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
              />
            </div>
          </div>

          {editingType === item.type && (
            <>
              {/* Name with Language Tabs */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Ad</label>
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
                <label className="block text-sm font-semibold text-gray-700 mb-3">Təsvir</label>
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
                  <label className="block text-xs font-medium text-gray-500 mb-1">Ad</label>
                  <p className="text-sm text-gray-900">{item.nameAz || item.name}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Təsvir</label>
                  <p className="text-sm text-gray-900">{item.descriptionAz || item.description}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Featured Management Tab
function FeaturedManagement() {
  const { t } = useI18n();
  const [featuredListings, setFeaturedListings] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedListings();
  }, []);

  const fetchFeaturedListings = async () => {
    try {
      setLoading(true);
      const response = await getAllPromotions({
        type: 'FEATURED',
        status: 'ACTIVE',
        limit: 50,
      });
      setFeaturedListings(response.data);
    } catch (error) {
      console.error('Error fetching featured listings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">{t('admin.loadingFeaturedListings')}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {t('admin.currentlyFeaturedListings')} ({featuredListings.length})
        </h3>

        {featuredListings.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {t('admin.noFeaturedListingsAtMoment')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredListings.map((promotion) => (
              <div
                key={promotion.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="font-medium text-gray-900 mb-2">
                  {promotion.listing?.title || t('admin.nA')}
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  {promotion.listing?.price} AZN
                </div>
                <div className="text-xs text-gray-500 mb-3">
                  {t('admin.owner')}: {promotion.listing?.owner?.profileData?.firstName || t('admin.nA')}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-gray-500">
                    👁️ {promotion.meta?.impressions || 0} {t('admin.impressions')} · 👆 {promotion.meta?.clicks || 0} {t('admin.clicks')}
                  </div>
                  <a
                    href={`/listings/${promotion.listingId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {t('common.view')}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg
              className="h-5 w-5 text-blue-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">{t('admin.featuredListingsInfo')}</h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                {t('admin.featuredListingsDescription')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
