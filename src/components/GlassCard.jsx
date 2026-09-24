import { forwardRef } from 'react';

const GlassCard = forwardRef(function GlassCard({ children, className = '', strong = false, ...props }, ref) {
  const base = strong ? 'glass-strong' : 'glass';
  return (
    <div ref={ref} className={`${base} rounded-2xl ${className}`} {...props}>
      {children}
    </div>
  );
});

export default GlassCard;