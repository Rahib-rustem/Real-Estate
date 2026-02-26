'use client';

import { useState } from 'react';
import { cn } from '@/design-system/utils';
import { OVERLAY_ICONS, ICON_CATEGORIES } from './icons';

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

type ActiveTool = 'draw' | 'icons' | null;

interface OverlayToolsProps {
  elementCount: number;
  isDrawingMode: boolean;
  drawColor: string;
  drawWidth: number;
  onAddText: () => void;
  onToggleDraw: () => void;
  onDrawColorChange: (color: string) => void;
  onDrawWidthChange: (width: number) => void;
  onAddIcon: (iconId: string) => void;
  onDeleteSelected: () => void;
  hasSelection: boolean;
}

export function OverlayTools({
  elementCount,
  isDrawingMode,
  drawColor,
  drawWidth,
  onAddText,
  onToggleDraw,
  onDrawColorChange,
  onDrawWidthChange,
  onAddIcon,
  onDeleteSelected,
  hasSelection,
}: OverlayToolsProps) {
  const [activeTool, setActiveTool] = useState<ActiveTool>(null);
  const [activeCategory, setActiveCategory] = useState(ICON_CATEGORIES[0].key);

  const handleToolToggle = (tool: ActiveTool) => {
    if (activeTool === tool) {
      setActiveTool(null);
      if (tool === 'draw' && isDrawingMode) onToggleDraw();
    } else {
      if (isDrawingMode && tool !== 'draw') onToggleDraw();
      setActiveTool(tool);
      if (tool === 'draw' && !isDrawingMode) onToggleDraw();
    }
  };

  const filteredIcons = OVERLAY_ICONS.filter((icon) => icon.category === activeCategory);

  return (
    <div className="space-y-3">
      {/* Element counter + delete */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">
          {elementCount} element
        </span>
        {hasSelection && (
          <button
            type="button"
            onClick={onDeleteSelected}
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Sil
          </button>
        )}
      </div>

      {/* Tool buttons */}
      <div className="flex flex-wrap gap-1.5">
        {/* Text — always adds a new text, no toggle */}
        <button
          type="button"
          onClick={onAddText}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Mətn əlavə et
        </button>

        {/* Draw toggle */}
        <button
          type="button"
          onClick={() => handleToolToggle('draw')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
            isDrawingMode
              ? 'border-primary-600 bg-primary-50 text-primary-700'
              : 'border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'
          )}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          {isDrawingMode ? 'Çəkməyi dayandır' : 'Çəkmək'}
        </button>

        {/* Icons toggle */}
        <button
          type="button"
          onClick={() => handleToolToggle('icons')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
            activeTool === 'icons'
              ? 'border-primary-600 bg-primary-50 text-primary-700'
              : 'border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'
          )}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Ikon
        </button>
      </div>

      {/* Keyboard shortcut hint */}
      {hasSelection && (
        <p className="text-[10px] text-gray-400">
          Delete / Backspace — seçilmişi sil
        </p>
      )}

      {/* Drawing sub-panel */}
      {isDrawingMode && (
        <div className="rounded-lg border border-primary-200 bg-primary-50/50 p-3 space-y-3">
          <div>
            <p className="text-xs text-gray-600 mb-1.5">Rəng</p>
            <div className="flex flex-wrap gap-1.5">
              {COLORS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onDrawColorChange(value)}
                  className={cn(
                    'w-7 h-7 rounded-full border-2 transition-all',
                    drawColor === value
                      ? 'border-primary-600 ring-2 ring-primary-300 ring-offset-1'
                      : 'border-gray-300 hover:border-gray-400'
                  )}
                  style={{ backgroundColor: value }}
                  title={label}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Qalınlıq</span>
              <span>{drawWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={1}
              value={drawWidth}
              onChange={(e) => onDrawWidthChange(parseInt(e.target.value))}
              className="w-full accent-primary-600 h-1.5"
            />
          </div>
        </div>
      )}

      {/* Icons panel with category tabs */}
      {activeTool === 'icons' && (
        <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2">
          {/* Category tabs */}
          <div className="flex flex-wrap gap-1">
            {ICON_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={cn(
                  'px-2 py-1 rounded text-[10px] font-medium transition-colors',
                  activeCategory === cat.key
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
          {/* Icons grid */}
          <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto">
            {filteredIcons.map((icon) => (
              <button
                key={icon.id}
                type="button"
                onClick={() => onAddIcon(icon.id)}
                className="flex flex-col items-center gap-0.5 p-1.5 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
                title={icon.label}
              >
                <svg
                  className="w-5 h-5 text-gray-700"
                  viewBox={icon.viewBox}
                  fill="currentColor"
                >
                  <path d={icon.svgPath} />
                </svg>
                <span className="text-[8px] text-gray-500 leading-tight text-center truncate w-full">
                  {icon.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
