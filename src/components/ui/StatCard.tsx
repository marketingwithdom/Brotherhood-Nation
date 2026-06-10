import React from 'react';
import { cn } from '../../lib/utils';
import { DivideIcon as LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  color?: 'brand' | 'green' | 'orange' | 'purple' | 'indigo' | 'emerald';
  className?: string;
}

const colorMap = {
  brand: 'bg-brand-50 border-brand-100 text-brand-600',
  green: 'bg-green-50 border-green-100 text-green-600',
  orange: 'bg-orange-50 border-orange-100 text-orange-600',
  purple: 'bg-purple-50 border-purple-100 text-purple-600',
  indigo: 'bg-indigo-50 border-indigo-100 text-indigo-600',
  emerald: 'bg-emerald-50 border-emerald-100 text-emerald-600',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  color = 'brand',
  className,
}) => {
  return (
    <div className={cn('stat-card', className)}>
      <div className="flex items-center justify-between mb-4">
        {icon && (
          <div className={cn('stat-icon', colorMap[color])}>
            {icon}
          </div>
        )}
        <span className="stat-label">{title}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <div className="stat-value">{value}</div>
      </div>
      {trend && (
        <div className="stat-trend mt-2">{trend}</div>
      )}
    </div>
  );
};
