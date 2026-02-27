'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface EmojiPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (emoji: { native: string; unified: string }) => void;
}

export function EmojiPicker({ open, onClose, onSelect }: EmojiPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [PickerComponent, setPickerComponent] = useState<React.ComponentType<any> | null>(null);
  const [emojiData, setEmojiData] = useState<any>(null);

  // Load emoji-mart dynamically
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    (async () => {
      const [dataModule, pickerModule] = await Promise.all([
        import('@emoji-mart/data'),
        import('@emoji-mart/react'),
      ]);
      if (cancelled) return;
      setEmojiData(dataModule.default);
      setPickerComponent(() => pickerModule.default);
    })();

    return () => { cancelled = true; };
  }, [open]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const timer = setTimeout(() => document.addEventListener('mousedown', handler), 100);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handler);
    };
  }, [open, onClose]);

  const handleEmojiSelect = useCallback((emoji: any) => {
    onSelect({ native: emoji.native, unified: emoji.unified });
  }, [onSelect]);

  if (!open) return null;

  return (
    <div className="absolute bottom-full left-0 mb-2 z-50" ref={containerRef}>
      {PickerComponent && emojiData ? (
        <PickerComponent
          data={emojiData}
          onEmojiSelect={handleEmojiSelect}
          theme="dark"
          set="twitter"
          previewPosition="none"
          skinTonePosition="search"
          maxFrequentRows={2}
          perLine={8}
        />
      ) : (
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 text-gray-400 text-sm">
          Yüklənir...
        </div>
      )}
    </div>
  );
}
