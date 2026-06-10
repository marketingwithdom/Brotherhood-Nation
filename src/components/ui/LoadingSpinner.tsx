import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';
import { CyberStatusDot } from './CyberBackground';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'lg',
  className,
  text,
}) => {
  const sizeMap = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
  };

  return (
    <div className={cn('flex flex-col items-center justify-center min-h-[400px] gap-4', className)}>
      <div className="relative">
        <Loader2 className={cn('animate-spin', sizeMap[size])} style={{ color: 'rgba(0,240,255,0.3)' }} />
        <div className="absolute -bottom-1 -right-1">
          <CyberStatusDot status="active" />
        </div>
      </div>
      {text && <p className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>{text}</p>}
    </div>
  );
};

export const LoadingSkeleton: React.FC<{
  className?: string;
  count?: number;
}> = ({ className, count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn('rounded-xl animate-pulse', className)} 
             style={{ background: 'rgba(45,74,163,0.1)' }} />
      ))}
    </>
  );
};