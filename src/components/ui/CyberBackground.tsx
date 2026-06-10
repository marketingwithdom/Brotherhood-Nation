import React, { useMemo } from 'react';

interface CyberBackgroundProps {
  variant?: 'grid' | 'dots' | 'orb' | 'particles';
  className?: string;
}

/**
 * CyberBackground — Animated futuristic background effects
 * 
 * Variants:
 * - grid: Scanning grid lines
 * - dots: Floating particle dots
 * - orb: Gradient orbs that float around
 * - particles: Small floating particles with glow
 */
export const CyberBackground: React.FC<CyberBackgroundProps> = ({
  variant = 'grid',
  className = '',
}) => {
  // Generate stable particle positions
  const particles = useMemo(() => {
    return Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1 + Math.random() * 3,
      delay: Math.random() * 5,
      duration: 3 + Math.random() * 4,
    }));
  }, []);

  if (variant === 'grid') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        {/* Scanning line */}
        <div className="absolute inset-0 cyber-grid-bg-sm" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/20 to-transparent animate-scan-line" />
        {/* Horizontal scanning line */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/15 to-transparent animate-scan-line" style={{ animationDelay: '4s' }} />
        </div>
      </div>
    );
  }

  if (variant === 'dots') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        <div className="absolute inset-0 cyber-dots-bg" />
        {/* Floating dots */}
        {particles.slice(0, 15).map((p) => (
          <div
            key={p.id}
            className="absolute w-1 h-1 rounded-full bg-neon-cyan/30 animate-float"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'particles') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full animate-particle-drift"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration + 6}s`,
              background: p.id % 3 === 0
                ? 'rgba(0, 240, 255, 0.4)'
                : p.id % 3 === 1
                  ? 'rgba(139, 92, 246, 0.3)'
                  : 'rgba(255, 215, 0, 0.25)',
              boxShadow: p.id % 3 === 0
                ? '0 0 6px rgba(0, 240, 255, 0.3)'
                : '0 0 4px rgba(139, 92, 246, 0.2)',
            }}
          />
        ))}
      </div>
    );
  }

  // Orb variant
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      <div className="gradient-orb bg-blue-600/15 animate-float-slow -top-48 -right-48" style={{ width: '500px', height: '500px' }} />
      <div className="gradient-orb bg-cyan-500/10 animate-float-slow -bottom-32 -left-32" style={{ width: '400px', height: '400px', animationDelay: '-3s' }} />
      <div className="gradient-orb bg-purple-600/10 animate-float-slow top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: '350px', height: '350px', animationDelay: '-6s' }} />
    </div>
  );
};

/**
 * CyberScanLine — A subtle scanning line overlay for cyber-themed containers
 */
export const CyberScanLine: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`absolute inset-0 overflow-hidden pointer-events-none rounded-[inherit] ${className || ''}`}>
    <div className="absolute left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/20 to-transparent animate-scan-line" />
  </div>
);

/**
 * CyberStatusDot — Small blinking dot for status indicators
 */
export const CyberStatusDot: React.FC<{
  status?: 'active' | 'idle' | 'error';
  className?: string;
}> = ({ status = 'idle', className }) => {
  const colors = {
    active: 'bg-neon-cyan shadow-[0_0_8px_rgba(0,240,255,0.5)]',
    idle: 'bg-gray-500',
    error: 'bg-red-500 shadow-[0_0_8px_rgba(255,50,50,0.5)]',
  };

  return (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full ${
        status === 'active' ? 'animate-glow-pulse' : ''
      } ${colors[status]} ${className || ''}`}
    />
  );
};

/**
 * DataStreamBar — An animated data visualization bar
 */
export const DataStreamBar: React.FC<{
  value: number;
  label?: string;
  className?: string;
}> = ({ value, label, className }) => (
  <div className={`space-y-1 ${className || ''}`}>
    {label && <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</p>}
    <div className="relative h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0, 240, 255, 0.08)' }}>
      <div
        className="h-full rounded-full relative"
        style={{
          width: `${Math.min(100, value)}%`,
          background: 'linear-gradient(90deg, rgba(0,240,255,0.3), rgba(0,240,255,0.6))',
          boxShadow: '0 0 12px rgba(0,240,255,0.2)',
          transition: 'width 0.6s ease-out',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-data-stream" />
      </div>
    </div>
  </div>
);