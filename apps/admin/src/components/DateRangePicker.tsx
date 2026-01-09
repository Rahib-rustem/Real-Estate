import { useState } from 'react';
import { Button } from './Button';
import { Card } from './Card';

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
  const [showPresets, setShowPresets] = useState(false);

  const defaultPresets = presets || [
    {
      label: 'Today',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'Last 7 Days',
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'Last 30 Days',
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'Last 90 Days',
      startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'This Month',
      startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'Last Month',
      startDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().split('T')[0],
      endDate: new Date(new Date().getFullYear(), new Date().getMonth(), 0).toISOString().split('T')[0],
    },
    {
      label: 'This Year',
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
    {
      label: 'Last Year',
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
          <input
            type="date"
            value={startDate}
            onChange={(e) => onChange(e.target.value, endDate)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onChange(startDate, e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowPresets(!showPresets)}
        >
          Presets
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
                <button
                  key={index}
                  onClick={() => handlePresetClick(preset)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

