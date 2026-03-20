/**
 * Filter bar design tokens - consistent styling for all filter controls
 */
export const FILTER_DROPDOWN_WIDTH = 140;
export const FILTER_INPUT_HEIGHT = 40;

export const filterDropdownTrigger = [
  'h-10 w-[140px] flex items-center justify-between',
  'px-3 rounded-lg shrink-0 flex-nowrap whitespace-nowrap',
  'bg-white border border-gray-300',
  'text-body-sm font-medium text-gray-700',
  'hover:border-gray-400 hover:bg-gray-50',
  'transition-colors duration-150',
].join(' ');

export const filterDropdownPanel = [
  'absolute mt-1.5 left-0',
  'bg-white rounded-lg',
  'border border-gray-300 shadow-lg',
  'z-[120] py-1',
].join(' ');

export const filterInputBase = [
  'h-10 flex items-center',
  'px-3 rounded-lg flex-nowrap',
  'bg-white border border-gray-300',
  'text-body-sm text-gray-700',
  'hover:border-gray-400 hover:bg-gray-50',
  'transition-colors duration-150',
].join(' ');

export const filterActionButton = [
  'h-10 flex items-center gap-2 flex-shrink-0',
  'px-4 rounded-lg flex-nowrap whitespace-nowrap',
  'border border-gray-300 bg-white',
  'text-body-sm font-medium text-gray-700',
  'hover:border-gray-400 hover:bg-gray-50',
  'transition-colors duration-150',
].join(' ');

export const filterSearchButton = [
  'h-10 px-5 rounded-lg flex-shrink-0',
  'flex items-center flex-nowrap whitespace-nowrap',
  'bg-white text-gray-800',
  'hover:bg-gray-50',
  'text-body-sm font-semibold',
  'transition-colors duration-150',
  'border border-gray-300',
].join(' ');
