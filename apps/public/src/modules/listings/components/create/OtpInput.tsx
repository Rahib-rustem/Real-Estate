import { useRef, useEffect, useState } from 'react';
import { cn } from '@/design-system/utils';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  error = false,
  disabled = false,
  autoFocus = false,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  // Initialize refs array
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, length);
  }, [length]);

  // Auto-focus first input
  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (index: number, newValue: string) => {
    // Only allow digits
    const digit = newValue.replace(/\D/g, '');
    
    // Handle paste or multiple digits (can happen with autocomplete or paste)
    if (digit.length > 1) {
      // Take first 6 digits
      const digits = digit.slice(0, length);
      onChange(digits);
      
      // Focus the last filled input or last input
      const nextIndex = Math.min(digits.length - 1, length - 1);
      setTimeout(() => {
        inputRefs.current[nextIndex]?.focus();
      }, 0);
      return;
    }

    // Single digit input
    if (digit) {
      // Update OTP value
      const currentOtp = value.split('');
      currentOtp[index] = digit;
      const updatedOtp = currentOtp.join('').slice(0, length);
      onChange(updatedOtp);

      // Auto-focus next input if digit entered and not at the end
      if (index < length - 1) {
        setTimeout(() => {
          inputRefs.current[index + 1]?.focus();
        }, 0);
      }
    } else {
      // Backspace - clear current digit
      const currentOtp = value.split('');
      currentOtp[index] = '';
      const updatedOtp = currentOtp.join('').slice(0, length);
      onChange(updatedOtp);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // Handle backspace
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    
    // Handle arrow keys
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleFocus = (index: number) => {
    setFocusedIndex(index);
  };

  const handleBlur = () => {
    setFocusedIndex(null);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pastedData.length > 0) {
      const digits = pastedData.slice(0, length);
      onChange(digits);
      
      // Focus the last filled input or last input
      const nextIndex = Math.min(Math.max(0, digits.length - 1), length - 1);
      setTimeout(() => {
        const targetInput = inputRefs.current[nextIndex];
        if (targetInput) {
          targetInput.focus();
          // Move cursor to end if input has value
          targetInput.setSelectionRange(targetInput.value.length, targetInput.value.length);
        }
      }, 0);
    }
  };

  return (
    <div 
      className="flex items-center justify-center gap-2"
      onPaste={handlePaste}
    >
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[index] || ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onFocus={() => handleFocus(index)}
          onBlur={handleBlur}
          disabled={disabled}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
          className={cn(
            'w-12 h-12 text-center text-2xl font-bold font-mono',
            'border-2 rounded-lg transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-offset-0',
            error
              ? 'border-error-500 focus:border-error-500 focus:ring-error-500 bg-error-50'
              : focusedIndex === index
              ? 'border-primary-500 focus:border-primary-500 focus:ring-primary-500 bg-primary-50'
              : 'border-gray-300 focus:border-primary-500 focus:ring-primary-500 bg-white',
            disabled && 'bg-gray-50 cursor-not-allowed opacity-50'
          )}
          aria-label={`OTP digit ${index + 1}`}
        />
      ))}
    </div>
  );
}
