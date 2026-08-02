import React from 'react';

type Variant = 'default' | 'success' | 'danger' | 'warning' | 'muted' | 'outline' | 'info';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
}

const variantStyles: Record<Variant, string> = {
  default: 'bg-white/5 text-[#A1A1AA] border border-[#2A2A2A]',
  success: 'bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/20',
  danger: 'bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/20',
  warning: 'bg-[#D97706]/10 text-[#D97706] border border-[#D97706]/20',
  muted: 'bg-transparent text-[#71717A] border border-[#2A2A2A]',
  outline: 'bg-transparent text-[#A1A1AA] border border-[#3B3B3B]',
  info: 'bg-white/5 text-[#FAFAFA] border border-[#3B3B3B]',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
};

export const Badge: React.FC<BadgeProps> = ({ 
  variant = 'default', 
  size = 'md', 
  className = '', 
  children,
  ...props
}) => {
  return (
    <span 
      className={`inline-flex items-center rounded-[6px] font-medium ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

export const SentimentBadge = ({ sentiment }: { sentiment: 'POS' | 'NEG' | 'NEU' }) => {
  const map: Record<string, Variant> = { POS: 'success', NEG: 'danger', NEU: 'muted' };
  return <Badge variant={map[sentiment]}>{sentiment}</Badge>;
};

export const StatusBadge = ({ status }: { status: 'NEW' | 'REVIEWED' | 'ACTIONED' }) => {
  const map: Record<string, Variant> = { NEW: 'warning', REVIEWED: 'info', ACTIONED: 'success' };
  return <Badge variant={map[status]}>{status}</Badge>;
};

export const PriorityBadge = ({ priority }: { priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' }) => {
  const map: Record<string, Variant> = { LOW: 'muted', MEDIUM: 'default', HIGH: 'warning', CRITICAL: 'danger' };
  return <Badge variant={map[priority]}>{priority}</Badge>;
};

export const RoleBadge = ({ role }: { role: 'ADMIN' | 'ANALYST' | 'VIEWER' }) => {
  const map: Record<string, Variant> = { ADMIN: 'info', ANALYST: 'default', VIEWER: 'muted' };
  return <Badge variant={map[role]}>{role}</Badge>;
};
