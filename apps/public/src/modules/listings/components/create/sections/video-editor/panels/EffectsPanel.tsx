'use client';

import { cn } from '@/design-system/utils';
import type { VideoEffect } from '@/modules/listings/types';

const EFFECTS: Array<[VideoEffect, string]> = [
  ['none', 'Standard'],
  ['cinematic', 'Cinematic'],
  ['warm', 'Warm'],
  ['cool', 'Cool'],
  ['bw', 'B&W'],
  ['vintage', 'Vintage'],
  ['vibrant', 'Vibrant'],
  ['soft', 'Soft'],
];

interface EffectsPanelProps {
  currentEffect: VideoEffect;
  onChange: (effect: VideoEffect) => void;
}

export function EffectsPanel({ currentEffect, onChange }: EffectsPanelProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {EFFECTS.map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={cn(
            'rounded-md px-3 py-2 text-xs font-medium transition-all min-w-[72px]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900',
            currentEffect === value
              ? 'bg-primary-600 text-white shadow-md'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
