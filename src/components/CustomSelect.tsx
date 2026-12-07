import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface CustomSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
  iconClassName?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  children,
  className = '',
  wrapperClassName = '',
  iconClassName = '',
  ...props
}) => {
  const isFullWidth = className.includes('w-full') || wrapperClassName.includes('w-full');
  const hasCustomBg = className.includes('bg-');
  const hasCustomText = className.includes('text-');
  const hasCustomBorder = className.includes('border-');
  const hasCustomHeight = /\bh-/.test(className);

  return (
    <div className={`relative ${isFullWidth ? 'flex w-full' : 'inline-flex'} items-center ${wrapperClassName}`}>
      <select
        className={`appearance-none pl-3 pr-8 text-xs font-medium rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] transition-colors cursor-pointer disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed ${
          !hasCustomHeight ? 'h-9' : ''
        } ${!hasCustomBg ? 'bg-white' : ''} ${
          !hasCustomBorder ? 'border-gray-200' : ''
        } ${!hasCustomText ? 'text-[#111827]' : ''} ${
          isFullWidth ? 'w-full' : ''
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className={`w-3.5 h-3.5 absolute right-2.5 pointer-events-none ${
          iconClassName || 'text-gray-500'
        }`}
      />
    </div>
  );
};
