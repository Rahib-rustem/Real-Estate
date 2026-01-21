import React, { useEffect, useRef } from 'react';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  indeterminate?: boolean;
}

export function Checkbox({
  label,
  description,
  error,
  indeterminate = false,
  className = '',
  disabled,
  ...props
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const baseStyles = 'h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500';
  const errorStyles = error ? 'border-red-300 text-red-600 focus:ring-red-500' : '';
  const input = (
    <input
      type="checkbox"
      className={`${baseStyles} ${errorStyles}`}
      disabled={disabled}
      ref={inputRef}
      {...props}
    />
  );

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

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
