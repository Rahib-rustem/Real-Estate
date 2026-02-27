export type PanelId = 'trim' | 'effects' | 'color' | 'transform' | 'crop' | 'audio' | 'overlay';

export type EditorTool = 'text' | 'draw' | 'emoji';

export interface PanelConfig {
  id: PanelId;
  label: string;
  icon: string; // Lucide-style icon name for reference
}

export const PANEL_CONFIGS: PanelConfig[] = [
  { id: 'trim', label: 'Kəsim', icon: 'scissors' },
  { id: 'effects', label: 'Effektlər', icon: 'palette' },
  { id: 'color', label: 'Rəng', icon: 'sun' },
  { id: 'transform', label: 'Transform', icon: 'rotate' },
  { id: 'crop', label: 'Kəs', icon: 'crop' },
  { id: 'audio', label: 'Səs', icon: 'music' },
  { id: 'overlay', label: 'Overlay', icon: 'edit' },
];
