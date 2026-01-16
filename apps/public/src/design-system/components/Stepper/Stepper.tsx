import { createContext, useContext, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Stepper Component
 *
 * A step indicator for multi-step forms and wizards.
 *
 * @example
 * <Stepper activeStep={1}>
 *   <Stepper.Step label="Account" description="Create account" />
 *   <Stepper.Step label="Details" description="Enter details" />
 *   <Stepper.Step label="Confirm" description="Review & confirm" />
 * </Stepper>
 */

type StepperContextValue = {
  activeStep: number;
  orientation: 'horizontal' | 'vertical';
  stepCount: number;
};

const StepperContext = createContext<StepperContextValue | null>(null);

const useStepperContext = () => {
  const context = useContext(StepperContext);
  if (!context) throw new Error('Step must be used within Stepper');
  return context;
};

const stepperVariants = cva('flex', {
  variants: {
    orientation: {
      horizontal: 'flex-row items-start',
      vertical: 'flex-col',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
});

const stepIndicatorVariants = cva(
  [
    'flex items-center justify-center shrink-0',
    'rounded-full font-semibold text-sm',
    'transition-all duration-300',
  ],
  {
    variants: {
      status: {
        completed: 'bg-primary-600 text-white',
        active: 'bg-primary-600 text-white ring-4 ring-primary-100',
        pending: 'bg-gray-200 text-gray-500',
      },
      size: {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12',
      },
    },
    defaultVariants: {
      status: 'pending',
      size: 'md',
    },
  }
);

const connectorVariants = cva('transition-colors duration-300', {
  variants: {
    orientation: {
      horizontal: 'h-0.5 flex-1 mx-4',
      vertical: 'w-0.5 h-8 ml-5 my-2',
    },
    completed: {
      true: 'bg-primary-600',
      false: 'bg-gray-200',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
    completed: false,
  },
});

export interface StepperProps extends VariantProps<typeof stepperVariants> {
  children: ReactNode;
  activeStep: number;
  className?: string;
  /** Show connector lines */
  showConnectors?: boolean;
}

export interface StepProps {
  /** Step index (auto-assigned if not provided) */
  index?: number;
  /** Step label */
  label: string;
  /** Step description */
  description?: string;
  /** Optional icon */
  icon?: ReactNode;
  /** Mark as completed regardless of activeStep */
  completed?: boolean;
  /** Mark as error state */
  error?: boolean;
  /** Optional onClick handler */
  onClick?: () => void;
  /** Custom className */
  className?: string;
}

// Check icon for completed steps
const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

// Error icon
const ErrorIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const Step = ({
  index = 0,
  label,
  description,
  icon,
  completed: forceCompleted,
  error,
  onClick,
  className,
}: StepProps) => {
  const { activeStep, orientation, stepCount } = useStepperContext();

  const isCompleted = forceCompleted || index < activeStep;
  const isActive = index === activeStep;
  const isPending = !isCompleted && !isActive;
  const isLast = index === stepCount - 1;
  const isClickable = !!onClick;

  const status = error ? 'pending' : isCompleted ? 'completed' : isActive ? 'active' : 'pending';

  return (
    <div
      className={cn(
        'flex',
        orientation === 'horizontal' ? 'flex-col items-center flex-1' : 'flex-row items-start',
        isClickable && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      <div
        className={cn(
          'flex items-center',
          orientation === 'horizontal' ? 'w-full' : ''
        )}
      >
        {/* Step Indicator */}
        <div
          className={cn(
            stepIndicatorVariants({ status, size: 'md' }),
            error && 'bg-error-600 text-white ring-error-100'
          )}
        >
          {error ? (
            <ErrorIcon />
          ) : isCompleted && !icon ? (
            <CheckIcon />
          ) : icon ? (
            icon
          ) : (
            index + 1
          )}
        </div>

        {/* Connector (Horizontal) */}
        {orientation === 'horizontal' && !isLast && (
          <div className={connectorVariants({ orientation, completed: isCompleted })} />
        )}
      </div>

      {/* Labels */}
      <div
        className={cn(
          orientation === 'horizontal' ? 'mt-3 text-center' : 'ml-4',
          'min-w-0'
        )}
      >
        <p
          className={cn(
            'text-sm font-medium truncate',
            isActive && 'text-primary-600',
            isCompleted && 'text-gray-900',
            isPending && 'text-gray-500',
            error && 'text-error-600'
          )}
        >
          {label}
        </p>
        {description && (
          <p
            className={cn(
              'text-xs mt-0.5 truncate',
              isActive || isCompleted ? 'text-gray-600' : 'text-gray-400'
            )}
          >
            {description}
          </p>
        )}
      </div>

      {/* Connector (Vertical) */}
      {orientation === 'vertical' && !isLast && (
        <div
          className={cn(
            connectorVariants({ orientation, completed: isCompleted }),
            'absolute left-5 top-12'
          )}
        />
      )}
    </div>
  );
};

export const Stepper = ({
  children,
  activeStep,
  orientation = 'horizontal',
  showConnectors = true,
  className,
}: StepperProps) => {
  const childArray = Array.isArray(children) ? children : [children];
  const stepCount = childArray.length;

  const resolvedOrientation = orientation ?? 'horizontal';

  return (
    <StepperContext.Provider value={{ activeStep, orientation: resolvedOrientation, stepCount }}>
      <div
        className={cn(stepperVariants({ orientation }), className)}
        role="group"
        aria-label="Progress steps"
      >
        {childArray.map((child, index) => {
          if (!child) return null;

          // Clone child with index prop
          const childElement = child as React.ReactElement<StepProps>;
          return (
            <Step
              key={index}
              {...childElement.props}
              index={index}
            />
          );
        })}
      </div>
    </StepperContext.Provider>
  );
};

Stepper.Step = Step;
Stepper.displayName = 'Stepper';
