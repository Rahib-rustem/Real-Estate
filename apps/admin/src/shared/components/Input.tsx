import React from 'react';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'datetime-local' | 'file' | 'textarea' | 'url' | 'tel';
  rows?: number;
}

export const Input = React.forwardRef<HTMLInputElement | HTMLTextAreaElement, InputProps>(function Input({
  label,
  error,
  helperText,
  icon,
  iconPosition = 'left',
  type = 'text',
  rows,
  className = '',
  ...props
}, ref) {
  const baseStyles = 'w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200';
  const errorStyles = error ? 'border-red-300 focus:ring-red-500' : 'border-gray-300';
  const iconStyles = icon && type !== 'textarea' ? (iconPosition === 'left' ? 'pl-10' : 'pr-10') : '';

  const isTextarea = type === 'textarea';

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && iconPosition === 'left' && !isTextarea && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
        {isTextarea ? (
          <textarea
            className={`${baseStyles} ${errorStyles} ${className}`}
            rows={rows || 3}
            ref={ref as React.Ref<HTMLTextAreaElement>}
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input
            type={type}
            className={`${baseStyles} ${errorStyles} ${iconStyles} ${className}`}
            ref={ref as React.Ref<HTMLInputElement>}
            {...props}
          />
        )}
        {icon && iconPosition === 'right' && !isTextarea && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helperText && !error && (
        <p className="mt-1 text-sm text-gray-500">{helperText}</p>
      )}
    </div>
  );
});
