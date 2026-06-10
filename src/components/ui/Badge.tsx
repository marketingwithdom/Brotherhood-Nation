import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  variant?: 'green' | 'blue' | 'yellow' | 'red' | 'gray' | 'purple' | 'orange';
  children: React.ReactNode;
  className?: string;
}

const badgeMap = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-gray-100 text-gray-600',
  purple: 'bg-purple-100 text-purple-700',
  orange: 'bg-orange-100 text-orange-700',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'gray',
  children,
  className,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
        badgeMap[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

export function getStatusBadge(status: string): BadgeProps['variant'] {
  switch (status) {
    case 'active':
    case 'approved':
    case 'completed':
    case 'closed_won':
    case 'launched':
      return 'green';
    case 'pending':
    case 'in_progress':
    case 'under_review':
    case 'idea':
      return 'blue';
    case 'closed_lost':
    case 'cancelled':
    case 'declined':
    case 'rejected':
    case 'suspended':
      return 'red';
    case 'onboarding':
      return 'purple';
    default:
      return 'gray';
  }
}

export function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ');
}
