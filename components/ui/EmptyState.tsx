import React from 'react';
import Link from 'next/link';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 text-center ${className}`}>
      {icon && (
        <div className="w-12 h-12 bg-[#181818] border border-[#2A2A2A] rounded-[12px] flex items-center justify-center mb-4 text-[#3B3B3B]">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-medium text-[#FAFAFA] mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-[#71717A] max-w-xs mb-5">{description}</p>
      )}
      {action && (
        action.href ? (
          <Link
            href={action.href}
            className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-colors"
          >
            {action.label}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-colors"
          >
            {action.label}
          </button>
        )
      )}
    </div>
  );
};
