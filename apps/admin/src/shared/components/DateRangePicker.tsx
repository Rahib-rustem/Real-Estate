import { useState } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { useI18n } from '@/shared/contexts/I18nContext';

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onChange: (startDate: string, endDate: string) => void;
  presets?: Array<{ label: string; startDate: string; endDate: string }>;
  className?: string;
}

export function DateRangePicker({
  startDate,
  endDate,
  onChange,
  presets,
  className = '',
}: DateRangePickerProps) {
  const { t } = useI18n();
  const [showPresets, setShowPresets] = useState(false);

  const defaultPresets = presets || [
    {
      label: t('common.today'),
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.last7Days'),
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.last30Days'),
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.last90Days'),
      startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.thisMonth'),
      startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.lastMonth'),
      startDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().split('T')[0],
      endDate: new Date(new Date().getFullYear(), new Date().getMonth(), 0).toISOString().split('T')[0],
    },
    {
      label: t('common.thisYear'),
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: t('common.lastYear'),
      startDate: new Date(new Date().getFullYear() - 1, 0, 1).toISOString().split('T')[0],
      endDate: new Date(new Date().getFullYear() - 1, 11, 31).toISOString().split('T')[0],
    },
  ];

  const handlePresetClick = (preset: { startDate: string; endDate: string }) => {
    onChange(preset.startDate, preset.endDate);
    setShowPresets(false);
  };

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center space-x-2">
        <div className="flex items-center space-x-2">
          <div className="w-36">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => onChange(e.target.value, endDate)}
              className="text-sm"
            />
          </div>
          <span className="text-gray-500">{t('common.to')}</span>
          <div className="w-36">
            <Input
              type="date"
              value={endDate}
              onChange={(e) => onChange(startDate, e.target.value)}
              className="text-sm"
            />
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowPresets(!showPresets)}
        >
          {t('common.presets')}
        </Button>
      </div>

      {showPresets && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowPresets(false)}
          />
          <Card className="absolute top-full mt-2 z-20 w-48 shadow-lg">
            <div className="p-2 space-y-1">
              {defaultPresets.map((preset, index) => (
                <Button
                  key={index}
                  onClick={() => handlePresetClick(preset)}
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-gray-700 hover:bg-gray-100"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
