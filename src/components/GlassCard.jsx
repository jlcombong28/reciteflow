export default function GlassCard({ children, className = '', strong = false, ...props }) {
  const base = strong ? 'glass-strong' : 'glass';
  return (
    <div className={`${base} rounded-2xl ${className}`} {...props}>
      {children}
    </div>
  );
}