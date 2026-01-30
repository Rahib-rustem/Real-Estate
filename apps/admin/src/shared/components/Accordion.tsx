import React, { useMemo, useState } from 'react';
import { ChevronDownIcon } from './icons';

export type AccordionTone =
  | 'indigo'
  | 'green'
  | 'purple'
  | 'yellow'
  | 'pink'
  | 'emerald'
  | 'cyan'
  | 'gray'
  | 'orange';

export interface AccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  tone?: AccordionTone;
  content: React.ReactNode;
  headerAction?: React.ReactNode;
  disabled?: boolean;
  collapsible?: boolean;
  className?: string;
  contentClassName?: string;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onToggle?: (id: string) => void;
  className?: string;
}

const toneStyles: Record<AccordionTone, { wrapper: string; icon: string }> = {
  indigo: { wrapper: 'bg-indigo-100', icon: 'text-indigo-600' },
  green: { wrapper: 'bg-green-100', icon: 'text-green-600' },
  purple: { wrapper: 'bg-purple-100', icon: 'text-purple-600' },
  yellow: { wrapper: 'bg-yellow-100', icon: 'text-yellow-600' },
  pink: { wrapper: 'bg-pink-100', icon: 'text-pink-600' },
  emerald: { wrapper: 'bg-emerald-100', icon: 'text-emerald-600' },
  cyan: { wrapper: 'bg-cyan-100', icon: 'text-cyan-600' },
  gray: { wrapper: 'bg-gray-100', icon: 'text-gray-600' },
  orange: { wrapper: 'bg-orange-100', icon: 'text-orange-600' },
};

export function Accordion({
  items,
  allowMultiple = true,
  defaultExpandedIds = [],
  expandedIds,
  onToggle,
  className = '',
}: AccordionProps) {
  const isControlled = expandedIds !== undefined;
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(
    new Set(defaultExpandedIds)
  );

  const expandedSet = useMemo(() => {
    return isControlled ? new Set(expandedIds) : internalExpanded;
  }, [expandedIds, internalExpanded, isControlled]);

  const handleToggle = (id: string) => {
    onToggle?.(id);
    if (isControlled) return;

    setInternalExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!allowMultiple) {
          next.clear();
        }
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {items.map((item) => {
        const isExpanded = item.collapsible === false || expandedSet.has(item.id);
        const tone: AccordionTone = (item.tone && toneStyles[item.tone] ? item.tone : 'gray');
        const styles = toneStyles[tone];
        const contentId = `${item.id}-content`;
        const header = (
          <div className="flex items-center justify-between w-full gap-4">
            <div className="flex items-center gap-3">
              {item.icon && (
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${styles.wrapper}`}>
                  <span className={styles.icon}>{item.icon}</span>
                </div>
              )}
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
                {item.subtitle && <p className="text-sm text-gray-500">{item.subtitle}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {item.headerAction && (
                <div onClick={(event) => event.stopPropagation()}>{item.headerAction}</div>
              )}
              {item.collapsible !== false && (
                <ChevronDownIcon
                  className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                />
              )}
            </div>
          </div>
        );

        return (
          <div
            key={item.id}
            className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${item.className || ''}`}
          >
            {item.collapsible === false ? (
              <div className="px-6 py-4">{header}</div>
            ) : (
              <button
                type="button"
                onClick={() => handleToggle(item.id)}
                disabled={item.disabled}
                aria-expanded={isExpanded}
                aria-controls={contentId}
                className={`w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${
                  item.disabled ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                {header}
              </button>
            )}
            {isExpanded && (
              <div id={contentId} className={`px-6 pb-6 ${item.contentClassName || ''}`}>
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
