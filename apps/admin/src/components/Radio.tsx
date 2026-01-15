import React from 'react';

interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
}

export function Radio({
  label,
  description,
  error,
  className = '',
  disabled,
  ...props
}: RadioProps) {
  const baseStyles = 'h-4 w-4 border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500';
  const errorStyles = error ? 'border-red-300 text-red-600 focus:ring-red-500' : '';
  const input = (
    <input
      type="radio"
      className={`${baseStyles} ${errorStyles}`}
      disabled={disabled}
      {...props}
    />
  );

  if (!label && !description) {
    return <div className={className}>{input}</div>;
  }

  return (
    <label
      className={`flex items-start gap-3 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {input}
      <span className="flex-1">
        {label && <span className="block text-sm font-medium text-gray-900">{label}</span>}
        {description && <span className="block text-xs text-gray-500">{description}</span>}
        {error && <span className="block text-xs text-red-600 mt-1">{error}</span>}
      </span>
    </label>
  );
}
