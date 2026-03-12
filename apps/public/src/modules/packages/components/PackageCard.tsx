'use client';

import { Package } from '@/shared/libs/api';
import { Button, Card, Badge } from '@/design-system';

// Using simple SVG icons instead of lucide-react
const CheckIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

interface PackageCardProps {
  pkg: Package;
  isSelected?: boolean;
  onSelect?: (pkg: Package) => void;
  showPurchaseButton?: boolean;
}

export function PackageCard({ pkg, isSelected, onSelect, showPurchaseButton = true }: PackageCardProps) {
  if (!pkg) return null;
  const tierColors: Record<string, string> = {
    basic: 'border-gray-300 bg-gray-50',
    silver: 'border-gray-400 bg-gray-100',
    gold: 'border-yellow-400 bg-yellow-50',
    platinum: 'border-purple-400 bg-purple-50',
    trial: 'border-green-300 bg-green-50',
  };

  const tierBadges: Record<string, { label: string; color: string }> = {
    basic: { label: 'Əsas', color: 'bg-gray-500' },
    silver: { label: 'Gümüş', color: 'bg-gray-600' },
    gold: { label: 'Qızıl', color: 'bg-yellow-500' },
    platinum: { label: 'Platin', color: 'bg-purple-500' },
    trial: { label: 'Pulsuz Sınaq', color: 'bg-green-500' },
  };

  const tier = pkg?.tier?.toLowerCase?.() ?? 'basic';
  const badge = tierBadges[tier] ?? tierBadges.basic;

  return (
    <Card
      className={`relative border-2 transition-all h-full flex flex-col ${
        isSelected
          ? 'border-blue-500 shadow-lg scale-105'
          : tierColors[tier] ?? tierColors.basic
      }`}
    >
      {isSelected && (
        <div className="absolute top-4 right-4 bg-blue-500 text-white rounded-full p-1">
          <CheckIcon />
        </div>
      )}

      <div className="p-5 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">{pkg.nameAz}</h3>
          <Badge className={badge.color}>{badge.label}</Badge>
        </div>

        <div className="mb-4">
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {(parseFloat(String(pkg.price ?? 0)) || 0).toFixed(2)} ₼
          </div>
          <div className="text-xs text-gray-600">{pkg.durationDays} gün</div>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Xidmət balansı:</span>
            <span className="font-semibold text-gray-900">
              {(parseFloat(String(pkg.serviceBalance ?? 0)) || 0).toFixed(2)} ₼
            </span>
          </div>

          {pkg.listingBalance && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600">Elan kvotası:</span>
              <span className="font-semibold text-gray-900">{pkg.listingBalance} elan</span>
            </div>
          )}

          {pkg.discountPercent > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600">Endirim:</span>
              <span className="font-semibold text-green-600">{pkg.discountPercent}%</span>
            </div>
          )}
        </div>

        {pkg.features && pkg.features.length > 0 && (
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-gray-900 mb-2">Daxildir:</h4>
            <ul className="space-y-1">
              {pkg.features.slice(0, 3).map((feature, index) => (
                <li key={index} className="text-xs text-gray-600 flex items-start">
                  <span className="text-green-500 mr-2 mt-0.5 flex-shrink-0">
                    <CheckIcon />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showPurchaseButton && onSelect && (
          <div className="mt-auto pt-4">
            <Button
              variant={isSelected ? 'primary' : 'outline'}
              className="w-full h-10"
              onClick={() => onSelect(pkg)}
            >
              {isSelected ? 'Seçildi' : 'Seç'}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
