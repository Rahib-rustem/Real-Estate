'use client';

import { Button } from '@/design-system';

interface ColorPanelProps {
  brightness: number;
  contrast: number;
  saturation: number;
  onBrightnessChange: (v: number) => void;
  onContrastChange: (v: number) => void;
  onSaturationChange: (v: number) => void;
  onReset: () => void;
}

function SliderRow({ label, value, min, max, step, suffix, onChange }: {
  label: string; value: number; min: number; max: number; step: number; suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1.5">
        <span>{label}</span>
        <span className="text-gray-300 font-medium">{Math.round(value * 100)}{suffix}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary-500"
      />
    </div>
  );
}

export function ColorPanel({
  brightness, contrast, saturation,
  onBrightnessChange, onContrastChange, onSaturationChange, onReset,
}: ColorPanelProps) {
  return (
    <div className="space-y-4">
      <SliderRow label="Parlaqlıq" value={brightness} min={-1} max={1} step={0.05} suffix="%" onChange={onBrightnessChange} />
      <SliderRow label="Kontrast" value={contrast} min={0} max={2} step={0.05} suffix="%" onChange={onContrastChange} />
      <SliderRow label="Doyğunluq" value={saturation} min={0} max={2} step={0.05} suffix="%" onChange={onSaturationChange} />
      <Button
        type="button"
        variant="link"
        size="sm"
        onClick={onReset}
        className="text-primary-400 hover:text-primary-300 px-0"
      >
        Sıfırla
      </Button>
    </div>
  );
}
