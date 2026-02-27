'use client';

import { cn } from '@/design-system/utils';
import type { VideoRotation, VideoFlip, VideoAspectRatio } from '@/modules/listings/types';

interface TransformPanelProps {
  rotate: VideoRotation;
  flip: VideoFlip;
  speed: number;
  aspectRatio: VideoAspectRatio;
  onRotateChange: (v: VideoRotation) => void;
  onFlipChange: (v: VideoFlip) => void;
  onSpeedChange: (v: number) => void;
  onAspectRatioChange: (v: VideoAspectRatio) => void;
}

function ChipGroup<T extends string | number>({ label, options, value, onChange }: {
  label: string;
  options: Array<[T, string]>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button
            key={String(v)}
            type="button"
            onClick={() => onChange(v)}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900',
              value === v
                ? 'bg-primary-600 text-white shadow-md'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TransformPanel({
  rotate, flip, speed, aspectRatio,
  onRotateChange, onFlipChange, onSpeedChange, onAspectRatioChange,
}: TransformPanelProps) {
  return (
    <div className="space-y-4">
      <ChipGroup
        label="Döndərmə"
        options={[[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']] as Array<[VideoRotation, string]>}
        value={rotate}
        onChange={onRotateChange}
      />
      <ChipGroup
        label="Əks etdirmə"
        options={[['none', 'Yox'], ['horizontal', 'Üfüqi'], ['vertical', 'Şaquli'], ['both', 'Hər ikisi']] as Array<[VideoFlip, string]>}
        value={flip}
        onChange={onFlipChange}
      />
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1.5">
          <span>Sürət</span>
          <span className="text-gray-300 font-medium">{speed}x</span>
        </div>
        <input
          type="range"
          min={0.25}
          max={4}
          step={0.25}
          value={speed}
          onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary-500"
        />
        <div className="flex justify-between text-[10px] text-gray-600 mt-1">
          <span>0.25x</span>
          <span>1x</span>
          <span>2x</span>
          <span>4x</span>
        </div>
      </div>
      <ChipGroup
        label="Nisbət"
        options={[['original', 'Orijinal'], ['16:9', '16:9'], ['9:16', '9:16'], ['4:3', '4:3'], ['1:1', '1:1']] as Array<[VideoAspectRatio, string]>}
        value={aspectRatio}
        onChange={onAspectRatioChange}
      />
    </div>
  );
}
