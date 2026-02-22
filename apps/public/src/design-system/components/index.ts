/**
 * Design System Components
 *
 * All reusable UI components with consistent styling and behavior.
 * Built with CVA (class-variance-authority) for type-safe variants.
 */

// ============================================
// Form Components
// ============================================
export { Button, type ButtonProps } from './Button';
export { Input, type InputProps } from './Input';
export { Select, type SelectProps, type SelectOption } from './Select';
export { Checkbox, type CheckboxProps } from './Checkbox';
export { Radio, type RadioProps } from './Radio';
export { Switch, type SwitchProps } from './Switch';
export { TextArea, type TextAreaProps } from './TextArea';
export { ImageUpload, type ImageUploadProps } from './ImageUpload';
export { PhoneInput, type PhoneInputProps } from './PhoneInput';
export { SearchInput, type SearchInputProps } from './SearchInput';
export { RangeSlider, type RangeSliderProps } from './RangeSlider';

// ============================================
// Form Groups
// ============================================
export { RadioGroup, RadioOption, type RadioGroupProps, type RadioOptionProps } from './RadioGroup';
export { CheckboxGroup, CheckboxOption, type CheckboxGroupProps, type CheckboxOptionProps } from './CheckboxGroup';

// ============================================
// Data Display
// ============================================
export { Card, CardHeader, CardBody, CardFooter, type CardProps } from './Card';
export { Badge, type BadgeProps } from './Badge';
export { Avatar, AvatarGroup, type AvatarProps, type AvatarGroupProps } from './Avatar';
export { Tag, TagGroup, type TagProps, type TagGroupProps } from './Tag';
export { DataTable, type DataTableProps, type Column } from './DataTable';
export { Carousel, type CarouselProps } from './Carousel';

// ============================================
// Navigation
// ============================================
export { Tabs, TabList, Tab, TabPanel, type TabsProps, type TabListProps, type TabProps, type TabPanelProps } from './Tabs';
export { Breadcrumb, BreadcrumbItem, type BreadcrumbProps, type BreadcrumbItemProps } from './Breadcrumb';
export { Pagination, type PaginationProps } from './Pagination';
export { Stepper, Step, type StepperProps, type StepProps } from './Stepper';
export {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownLinkItem,
  DropdownDivider,
  DropdownLabel,
  type DropdownProps,
  type DropdownTriggerProps,
  type DropdownMenuProps,
  type DropdownItemProps,
  type DropdownLinkItemProps,
} from './Dropdown';

// ============================================
// Feedback
// ============================================
export { Alert, type AlertProps } from './Alert';
export { Loading, Skeleton, type LoadingProps, type SkeletonProps } from './Loading';
export { Progress, CircularProgress, type ProgressProps, type CircularProgressProps } from './Progress';
export { Toast, ToastContainer, ToastProvider, useToast, type ToastProps } from './Toast';
export { EmptyState, EmptyStateIcons, type EmptyStateProps } from './EmptyState';

// ============================================
// Overlay
// ============================================
export {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ConfirmModal,
  type ModalProps,
  type ConfirmModalProps,
} from './Modal';
export { Tooltip, type TooltipProps } from './Tooltip';

// ============================================
// Disclosure
// ============================================
export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  type AccordionProps,
  type AccordionItemProps,
  type AccordionTriggerProps,
  type AccordionContentProps,
} from './Accordion';
