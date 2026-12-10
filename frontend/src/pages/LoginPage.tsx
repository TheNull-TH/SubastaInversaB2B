import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

import type { ChangeEvent, FormEvent } from 'react';

// ── UI Components ──────────────────────────────────────────────
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Badge } from '../components/ui/Badge.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Spinner } from '../components/ui/Spinner.tsx';

export function LoginPage(): React.ReactElement {
  const navigate = useNavigate();
  const { login, isLoading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string>('');
  const [formLoading, setFormLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);
    try {
      await login({ email, password });
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const apiError = err as { status?: number };
      if (apiError.status === 400 || apiError.status === 401) {
        setFormError('Credenciales incorrectas');
      } else {
        setFormError('Error al iniciar sesión. Intenta de nuevo.');
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-neutral-900 font-sans flex flex-col">
      {/* ── Top bar ───────────────────────────────────────────── */}
      <header className="w-full bg-surface border-b border-neutral-200">
        <div className="flex items-center justify-between w-full px-6 max-w-7xl mx-auto h-16">
          <a className="flex items-center gap-2.5" href="#">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-light text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-base font-semibold text-primary-default">
              Subastas Inversas B2B
            </span>
          </a>

          <div className="flex items-center gap-2 text-neutral-500">
            <span className="text-sm text-second-light">
              <svg className="w-4 h-4 inline mr-1" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
              </svg>
              SOC 2 Type II
            </span>
          </div>
        </div>
      </header>

      {/* ── Main content ──────────────────────────────────────── */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px]">
          <Card className="shadow-lg border-0">
            {/* Brand / Header */}
            <div className="flex flex-col items-center text-center mb-8">
              <span className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center text-white mb-4">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h1 className="text-lg font-semibold text-neutral-900">
                Subastas Inversas B2B
              </h1>
              <p className="text-sm text-neutral-500 mt-1.5">
                Portal de compras seguras para compradores empresariales y proveedores institucionales.
              </p>
            </div>

            {/* ── Form ──────────────────────────────────────────── */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {formError && (
                <Alert type="error" className="mb-4">
                  {formError}
                </Alert>
              )}

              <Input
                label="Correo electrónico"
                type="email"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                placeholder="nombre@empresa.com"
                autoComplete="email"
                required
              />

              <Input
                label="Contraseña"
                type="password"
                value={password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
                required
              />

              {/* Remember / Forgot */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input className="w-4 h-4 rounded border-neutral-300 text-primary-light focus:ring-primary-light" type="checkbox" />
                  <span className="text-sm text-neutral-600">Recordarme</span>
                </label>
                <a className="text-sm font-medium text-primary-light hover:text-primary-dark transition-colors" href="#">
                  ¿Olvidaste tu contraseña?
                </a>
              </div>

              <Button type="submit" className="w-full" disabled={formLoading}>
                {formLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner size="sm" className="mr-1" />
                    Iniciando sesión…
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Iniciar sesión
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <path d="M5 12h14m0 0L12 7m5 5L12 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </Button>
            </form>

            {/* Enterprise divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-neutral-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-surface px-3 text-xs font-semibold text-neutral-500">
                  Acceso Empresarial
                </span>
              </div>
            </div>

            {/* Secondary links */}
            <p className="text-center text-sm text-neutral-500">
              ¿Nueva organización?{' '}
              <a className="text-sm font-medium text-primary-light hover:text-primary-dark transition-colors" href="#">
                Solicita acceso empresarial
              </a>
              <span className="mx-1 text-neutral-300">·</span>{' '}
              <a className="text-sm font-medium text-primary-light hover:text-primary-dark transition-colors" href="#">
                Contactar soporte
              </a>
            </p>
          </Card>
        </div>
      </main>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="w-full bg-surface border-t border-neutral-200">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
          <p className="text-xs text-neutral-500">
            © 2025 Subastas Inversas B2B
            <span className="hidden sm:inline"> · Todos los derechos reservados.</span>
          </p>
          <nav className="flex flex-wrap justify-center items-center gap-6">
            <a className="text-xs text-neutral-500 hover:text-primary-light transition-colors" href="#">
              Seguridad SOC 2
            </a>
            <a className="text-xs text-neutral-500 hover:text-primary-light transition-colors" href="#">
              Política de Privacidad
            </a>
            <a className="text-xs text-neutral-500 hover:text-primary-light transition-colors" href="#">
              Términos de Servicio
            </a>
            <a className="text-xs text-neutral-500 hover:text-primary-light transition-colors" href="#">
              Soporte Empresarial
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}