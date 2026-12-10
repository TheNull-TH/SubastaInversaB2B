export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: 'default' | 'blue' | 'white';
  inline?: boolean;
}

const sizes: Record<string, string> = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
const colors: Record<string, string> = { default: 'text-slate-400', blue: 'text-blue-500', white: 'text-white' };

export function Spinner({ size = 'md', color = 'default', inline = false }: SpinnerProps): React.ReactElement {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${sizes[size]} ${colors[color]}`} role="status" aria-label="Cargando" style={{ display: inline ? 'inline-block' : 'flex' }}><span className="sr-only">Cargando...</span></span>;
}

export function SpinnerOverlay({ label = 'Cargando...' }: { label?: string }): React.ReactElement {
  return <div className="flex flex-col items-center justify-center gap-3 p-8"><Spinner size="lg" />{label && <p className="text-sm text-slate-500">{label}</p>}</div>;
}