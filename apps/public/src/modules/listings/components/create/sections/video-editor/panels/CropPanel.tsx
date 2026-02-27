'use client';

import { Button, Input } from '@/design-system';
import { cn } from '@/design-system/utils';
import type { VideoCrop } from '@/modules/listings/types';

interface CropPanelProps {
  crop?: VideoCrop;
  onCropChange: (crop: VideoCrop | undefined) => void;
  hasCropEdit: boolean;
}

const DEFAULT_CROP: VideoCrop = { x: 0, y: 0, width: 100, height: 100 };

export function CropPanel({ crop, onCropChange, hasCropEdit }: CropPanelProps) {
  const current = crop ?? DEFAULT_CROP;

  const update = (field: keyof VideoCrop, value: number) => {
    onCropChange({ ...current, [field]: value });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="X offset %"
          type="number"
          size="sm"
          min={0}
          max={100}
          value={current.x}
          onChange={(e) => update('x', Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          containerClassName="[&_label]:text-gray-400 [&_label]:text-xs [&_input]:bg-gray-800 [&_input]:border-gray-700 [&_input]:text-gray-200"
        />
        <Input
          label="Y offset %"
          type="number"
          size="sm"
          min={0}
          max={100}
          value={current.y}
          onChange={(e) => update('y', Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          containerClassName="[&_label]:text-gray-400 [&_label]:text-xs [&_input]:bg-gray-800 [&_input]:border-gray-700 [&_input]:text-gray-200"
        />
        <Input
          label="En (Width) %"
          type="number"
          size="sm"
          min={0}
          max={100}
          value={current.width}
          onChange={(e) => update('width', Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          containerClassName="[&_label]:text-gray-400 [&_label]:text-xs [&_input]:bg-gray-800 [&_input]:border-gray-700 [&_input]:text-gray-200"
        />
        <Input
          label="Hündürlük %"
          type="number"
          size="sm"
          min={0}
          max={100}
          value={current.height}
          onChange={(e) => update('height', Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          containerClassName="[&_label]:text-gray-400 [&_label]:text-xs [&_input]:bg-gray-800 [&_input]:border-gray-700 [&_input]:text-gray-200"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Tam', crop: { x: 0, y: 0, width: 100, height: 100 } },
          { label: 'Mərkəz 80%', crop: { x: 10, y: 10, width: 80, height: 80 } },
          { label: 'Mərkəz 50%', crop: { x: 25, y: 25, width: 50, height: 50 } },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onCropChange(preset.crop)}
            className={cn(
              'px-3 py-1.5 rounded-md bg-gray-800 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {hasCropEdit && (
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => onCropChange(undefined)}
          className="text-primary-400 hover:text-primary-300 px-0"
        >
          Sıfırla
        </Button>
      )}
    </div>
  );
}
