'use client';

import { useState } from 'react';
import { Button } from '@/design-system';
import { cn } from '@/design-system/utils';

const COLORS = [
  { value: '#ffffff', label: 'Ağ' },
  { value: '#000000', label: 'Qara' },
  { value: '#ef4444', label: 'Qırmızı' },
  { value: '#facc15', label: 'Sarı' },
  { value: '#3b82f6', label: 'Mavi' },
  { value: '#22c55e', label: 'Yaşıl' },
  { value: '#f97316', label: 'Narıncı' },
  { value: '#a855f7', label: 'Bənövşəyi' },
];

interface OverlayToolbarProps {
  elementCount: number;
  isDrawingMode: boolean;
  drawColor: string;
  drawWidth: number;
  hasSelection: boolean;
  onAddText: () => void;
  onToggleDraw: () => void;
  onDrawColorChange: (color: string) => void;
  onDrawWidthChange: (width: number) => void;
  onAddEmoji: () => void;
  onDeleteSelected: () => void;
}

export function OverlayToolbar({
  elementCount, isDrawingMode, drawColor, drawWidth, hasSelection,
  onAddText, onToggleDraw, onDrawColorChange, onDrawWidthChange,
  onAddEmoji, onDeleteSelected,
}: OverlayToolbarProps) {
  const [showDrawOptions, setShowDrawOptions] = useState(false);

  const handleDrawToggle = () => {
    onToggleDraw();
    setShowDrawOptions(!isDrawingMode);
  };

  return (
    <div className="space-y-3">
      {/* Element counter + delete */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">{elementCount} element</span>
        {hasSelection && (
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={onDeleteSelected}
            leftIcon={
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            }
          >
            Sil
          </Button>
        )}
      </div>

      {/* Tool buttons */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onAddText}
          className="bg-gray-800 text-gray-300 hover:bg-gray-700 min-h-[44px]"
          leftIcon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          }
        >
          Mətn
        </Button>

        <Button
          type="button"
          variant={isDrawingMode ? 'primary' : 'ghost'}
          size="sm"
          onClick={handleDrawToggle}
          className={cn(
            'min-h-[44px]',
            !isDrawingMode && 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          )}
          leftIcon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          }
        >
          {isDrawingMode ? 'Dayandır' : 'Çəkmək'}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onAddEmoji}
          className="bg-gray-800 text-gray-300 hover:bg-gray-700 min-h-[44px]"
          leftIcon={<span className="text-base leading-none">😊</span>}
        >
          Emoji
        </Button>
      </div>

      {/* Keyboard shortcut hint */}
      {hasSelection && (
        <p className="text-[10px] text-gray-600">
          Delete / Backspace — seçilmişi sil
        </p>
      )}

      {/* Drawing options */}
      {(isDrawingMode || showDrawOptions) && isDrawingMode && (
        <div className="rounded-md bg-gray-800/50 border border-gray-700 p-3 space-y-3">
          <div>
            <p className="text-xs text-gray-400 mb-2">Rəng</p>
            <div className="flex flex-wrap gap-2">
              {COLORS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onDrawColorChange(value)}
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-all min-w-[32px] min-h-[32px]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                    drawColor === value
                      ? 'border-primary-500 ring-2 ring-primary-500/30 ring-offset-1 ring-offset-gray-900'
                      : 'border-gray-600 hover:border-gray-500'
                  )}
                  style={{ backgroundColor: value }}
                  title={label}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1.5">
              <span>Qalınlıq</span>
              <span className="text-gray-300">{drawWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={1}
              value={drawWidth}
              onChange={(e) => onDrawWidthChange(parseInt(e.target.value))}
              className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
