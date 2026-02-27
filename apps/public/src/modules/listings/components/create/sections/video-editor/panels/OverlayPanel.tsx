'use client';

import { OverlayToolbar } from '../overlay/OverlayToolbar';

interface OverlayPanelProps {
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

export function OverlayPanel(props: OverlayPanelProps) {
  return <OverlayToolbar {...props} />;
}
