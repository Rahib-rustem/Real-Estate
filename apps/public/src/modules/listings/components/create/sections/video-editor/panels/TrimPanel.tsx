'use client';

import { RangeSlider } from '@/design-system';

interface TrimPanelProps {
  duration: number;
  trimRange: [number, number];
  onTrimChange: (value: [number, number]) => void;
  disabled: boolean;
}

const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export function TrimPanel({ duration, trimRange, onTrimChange, disabled }: TrimPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Ümumi: {formatTime(duration)}</span>
        <span>Aralıq: {formatTime(trimRange[0])} – {formatTime(trimRange[1] || duration)}</span>
      </div>
      <RangeSlider
        min={0}
        max={duration || 1}
        step={0.1}
        value={trimRange}
        onChange={onTrimChange}
        formatValue={(value) => formatTime(value)}
        showLabels
        disabled={disabled}
        ariaLabel="Video trim range"
      />
    </div>
  );
}
