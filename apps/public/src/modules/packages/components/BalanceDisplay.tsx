'use client';

import { ServiceBalance, ListingBalance } from '@/shared/libs/api';
import { Card, Loading } from '@/design-system';

// Using simple SVG icons instead of lucide-react
const WalletIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
  </svg>
);

const FileTextIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

interface BalanceDisplayProps {
  serviceBalance?: ServiceBalance | null;
  listingBalance?: ListingBalance | null;
  loading?: boolean;
}

export function BalanceDisplay({ serviceBalance, listingBalance, loading }: BalanceDisplayProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6">
          <Loading />
        </Card>
        {listingBalance != null && (
          <Card className="p-6">
            <Loading />
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {serviceBalance != null && (
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-lg">
                <WalletIcon />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600">Xidmət balansı</h3>
                <p className="text-xs text-gray-500">Promosiyalar üçün</p>
              </div>
            </div>
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {serviceBalance ? parseFloat(serviceBalance.balance).toFixed(2) : '0.00'} ₼
          </div>
          {serviceBalance && (
            <p className="text-xs text-gray-500 mt-2">
              Son yenilənmə: {new Date(serviceBalance.lastUpdated).toLocaleDateString('az-AZ')}
            </p>
          )}
        </Card>
      )}

      {listingBalance != null && (
        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500 rounded-lg">
                <FileTextIcon />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600">Elan kvotası</h3>
                <p className="text-xs text-gray-500">Pulsuz elanlar üçün</p>
              </div>
            </div>
          </div>
          {listingBalance && listingBalance.quota != null ? (
            <>
              <div className="text-3xl font-bold text-gray-900 mb-2">
                {(listingBalance.quota || 0) - (listingBalance.used || 0)} / {listingBalance.quota || 0}
              </div>
              {listingBalance.quota > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{
                      width: `${(((listingBalance.quota || 0) - (listingBalance.used || 0)) / (listingBalance.quota || 1)) * 100}%`,
                    }}
                  />
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2">
                {listingBalance.used || 0} elan istifadə olunub
              </p>
            </>
          ) : (
            <div className="text-3xl font-bold text-gray-900">0 / 0</div>
          )}
        </Card>
      )}
    </div>
  );
}
