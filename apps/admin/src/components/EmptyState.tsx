import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const defaultIcon = (
  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
  </svg>
);

const sizeStyles = {
  sm: {
    icon: 'w-8 h-8',
    title: 'text-lg',
    description: 'text-sm',
    padding: 'p-8',
  },
  md: {
    icon: 'w-12 h-12',
    title: 'text-xl',
    description: 'text-base',
    padding: 'p-12',
  },
  lg: {
    icon: 'w-16 h-16',
    title: 'text-2xl',
    description: 'text-lg',
    padding: 'p-16',
  },
};

export function EmptyState({
  icon = defaultIcon,
  title,
  description,
  action,
  size = 'md',
}: EmptyStateProps) {
  const styles = sizeStyles[size];

  return (
    <div className={`text-center ${styles.padding}`}>
      <div className="flex justify-center mb-4">
        <div className={`${styles.icon} text-gray-400`}>
          {icon}
        </div>
      </div>
      <h3 className={`${styles.title} font-semibold text-gray-900 mb-2`}>
        {title}
      </h3>
      {description && (
        <p className={`${styles.description} text-gray-600 mb-6 max-w-md mx-auto`}>
          {description}
        </p>
      )}
      {action && (
        <div className="flex justify-center">
          {action}
        </div>
      )}
    </div>
  );
}

