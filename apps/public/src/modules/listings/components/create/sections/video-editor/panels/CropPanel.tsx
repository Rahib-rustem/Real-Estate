'use client';

import type { VideoCrop } from '@/modules/listings/types';

interface CropPanelProps {
  crop?: VideoCrop;
  onCropChange: (crop: VideoCrop | undefined) => void;
  hasCropEdit: boolean;
}

function CropInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
        className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-1.5 text-xs text-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
      />
    </div>
  );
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
        <CropInput label="X offset %" value={current.x} onChange={(v) => update('x', v)} />
        <CropInput label="Y offset %" value={current.y} onChange={(v) => update('y', v)} />
        <CropInput label="En (Width) %" value={current.width} onChange={(v) => update('width', v)} />
        <CropInput label="Hündürlük %" value={current.height} onChange={(v) => update('height', v)} />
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
            className="px-3 py-1.5 rounded-lg bg-gray-800 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>
      {hasCropEdit && (
        <button
          type="button"
          onClick={() => onCropChange(undefined)}
          className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
        >
          Sıfırla
        </button>
      )}
    </div>
  );
}
