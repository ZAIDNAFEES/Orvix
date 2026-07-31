import React from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
}

export const TiltCard: React.FC<TiltCardProps> = ({ children, className = '' }) => {
  return (
    <div className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#0F0F15]/90 backdrop-blur-2xl shadow-[0_25px_70px_rgba(0,0,0,0.8)] transition-all duration-300 ${className}`}>
      {/* Top Ambient Glow Bar */}
      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
      
      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
