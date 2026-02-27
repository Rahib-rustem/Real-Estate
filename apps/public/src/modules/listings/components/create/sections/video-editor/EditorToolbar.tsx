'use client';

import { cn } from '@/design-system/utils';
import type { PanelId } from './types';

interface ToolbarButton {
  id: PanelId;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

interface EditorToolbarProps {
  activePanel: PanelId | null;
  onPanelToggle: (panel: PanelId) => void;
  disabled: boolean;
  badges: Partial<Record<PanelId, string | undefined>>;
}

const TOOLBAR_BUTTONS: Omit<ToolbarButton, 'badge'>[] = [
  {
    id: 'trim',
    label: 'Kəsim',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
      </svg>
    ),
  },
  {
    id: 'effects',
    label: 'Effektlər',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
      </svg>
    ),
  },
  {
    id: 'color',
    label: 'Rəng',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    id: 'transform',
    label: 'Transform',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
  {
    id: 'crop',
    label: 'Kəs',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 3v4M3 7h4m10 0h4M7 17v4m10-4v4m4-14v10H7V7h14z" />
      </svg>
    ),
  },
  {
    id: 'audio',
    label: 'Səs',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
      </svg>
    ),
  },
  {
    id: 'overlay',
    label: 'Overlay',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
];

export function EditorToolbar({ activePanel, onPanelToggle, disabled, badges }: EditorToolbarProps) {
  return (
    <div className="flex flex-wrap gap-1.5 p-2 bg-gray-900 rounded-xl border border-gray-800">
      {TOOLBAR_BUTTONS.map((btn) => {
        const isActive = activePanel === btn.id;
        const badge = badges[btn.id];
        return (
          <button
            key={btn.id}
            type="button"
            onClick={() => onPanelToggle(btn.id)}
            disabled={disabled}
            className={cn(
              'flex flex-col items-center gap-1 px-3 py-2 rounded-md text-xs font-medium transition-all min-w-[72px] lg:min-w-[80px] min-h-[56px] relative',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900',
              disabled && 'opacity-50 cursor-not-allowed',
              isActive
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
            )}
          >
            {btn.icon}
            <span className="leading-none">{btn.label}</span>
            {badge && (
              <span className={cn(
                'absolute -top-1 -right-1 px-1.5 py-0.5 text-[9px] font-bold rounded-full',
                isActive ? 'bg-white text-primary-600' : 'bg-primary-500 text-white'
              )}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
