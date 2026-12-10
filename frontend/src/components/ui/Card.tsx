export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'bordered' | 'raised';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, variant = 'default', padding = 'md', className = '', ...props }: CardProps): React.ReactElement {
  const paddings: Record<string, string> = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8' };
  const variants: Record<string, string> = { default: 'bg-white', bordered: 'bg-white border border-slate-200', raised: 'bg-white shadow-md shadow-slate-200/50' };
  return <div className={`rounded-xl ${variants[variant]} ${paddings[padding]} transition-shadow hover:shadow-sm ${className}`} {...props}>{children}</div>;
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement { return <div className={`mb-4 ${className}`}>{children}</div>; }
export function CardTitle({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement { return <h3 className={`text-lg font-semibold text-slate-900 ${className}`}>{children}</h3>; }
export function CardDescription({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement { return <p className={`text-sm text-slate-500 ${className}`}>{children}</p>; }
export function CardContent({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement { return <div className={className}>{children}</div>; }
export function CardFooter({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement { return <div className={`mt-4 pt-4 border-t border-slate-100 ${className}`}>{children}</div>; }