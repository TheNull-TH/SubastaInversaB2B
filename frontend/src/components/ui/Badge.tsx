export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'blue' | 'green' | 'red' | 'yellow' | 'slate';
  size?: 'sm' | 'md';
}

const variantClasses: Record<string, string> = {
  default: 'bg-slate-100 text-slate-700',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
  blue: 'bg-blue-100 text-blue-700',
  green: 'bg-emerald-100 text-emerald-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  slate: 'bg-slate-100 text-slate-700',
};

export function Badge({ children, variant = 'default', size = 'md', className = '', ...props }: BadgeProps): React.ReactElement {
  const sizes = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-xs font-medium px-2 py-0.5 rounded-full';
  return <span className={`inline-flex items-center rounded-full ${sizes} ${variantClasses[variant]} ${className}`} {...props}>{children}</span>;
}