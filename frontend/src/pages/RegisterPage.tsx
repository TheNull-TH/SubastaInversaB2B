import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Spinner } from '../components/ui/Spinner.tsx';
import { Select } from '../components/ui/Select.tsx';

export function RegisterPage(): React.ReactElement {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState<'requester' | 'supplier'>('requester');
  const [formError, setFormError] = useState<string>('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (password !== confirmPassword) {
      setFormError('Las contraseñas no coinciden');
      return;
    }

    setFormLoading(true);
    try {
      await register({
        name,
        email,
        password,
        confirmPassword,
        companyName,
        role,
      });
      navigate('/login');
    } catch {
      setFormError('Error al crear la cuenta. Inténtalo de nuevo.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0d1c2e] font-sans flex flex-col">
      {/* ── Top Bar ─────────────────────────────────────────── */}
      <header className="w-full bg-white border-b border-[#e2e8f0]">
        <div className="flex items-center justify-between w-full px-6 max-w-7xl mx-auto h-16">
          <a className="flex items-center gap-2.5" href="#">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#001c70] text-white">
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
            <span className="text-lg font-semibold text-[#001c70] tracking-tight">
              Subastas Inversas B2B
            </span>
          </a>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#eff4ff] border border-[#c4c5d5]">
            <svg className="w-4 h-4 text-[#006a63]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
            </svg>
            <span className="text-xs font-semibold text-[#00504a]">SOC 2 Type II Encrypted</span>
          </div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────── */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[480px] bg-white border border-[#c4c5d5] rounded-xl p-6 lg:p-8 shadow-lg">
          {/* Card Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <span className="w-12 h-12 rounded-xl bg-[#001c70] flex items-center justify-center text-white mb-4 shadow-sm">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M20 8v6m3-3h-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h1 className="text-lg font-semibold text-[#0d1c2e] mb-1">Crear cuenta</h1>
            <p className="text-sm text-[#475569]">Completa el formulario para registrarte</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <Alert type="error" className="mb-2">
                {formError}
              </Alert>
            )}

            <Input
              label="Nombre completo"
              type="text"
              value={name}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
              placeholder="Ej. Carlos Mendoza"
              autoComplete="name"
              required
            />

            <Input
              label="Correo electrónico"
              type="email"
              value={email}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              placeholder="nombre@empresa.com"
              autoComplete="email"
              required
            />

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Input
                    type={passwordVisible ? 'text' : 'password'}
                    value={password}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordVisible(!passwordVisible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0d1c2e] transition-colors"
                  >
                    {passwordVisible ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <line
                          x1="1"
                          y1="1"
                          x2="23"
                          y2="23"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0d1c2e] mb-1.5">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Input
                    type={confirmVisible ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                    placeholder="Confirma tu contraseña"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setConfirmVisible(!confirmVisible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0d1c2e] transition-colors"
                  >
                    {confirmVisible ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <line
                          x1="1"
                          y1="1"
                          x2="23"
                          y2="23"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <Input
              label="Nombre de la empresa (opcional)"
              type="text"
              value={companyName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setCompanyName(e.target.value)}
              placeholder="Ej. Industrias del Norte S.A."
            />

            <div className="pt-2">
              <span className="block text-sm font-semibold text-[#0d1c2e] mb-2">
                Rol en la plataforma
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('requester')}
                  className={`relative flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                    role === 'requester'
                      ? 'border-[#001c70] bg-[#eff4ff]'
                      : 'border-[#c4c5d5] bg-white hover:bg-[#eff4ff]'
                  }`}
                >
                  <svg
                    className={`w-4 h-4 ${role === 'requester' ? 'text-[#001c70]' : 'text-[#475569]'}`}
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span
                    className={`text-sm font-semibold ${
                      role === 'requester' ? 'text-[#001c70]' : 'text-[#475569]'
                    }`}
                  >
                    Solicitante (Compra)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('supplier')}
                  className={`relative flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                    role === 'supplier'
                      ? 'border-[#001c70] bg-[#eff4ff]'
                      : 'border-[#c4c5d5] bg-white hover:bg-[#eff4ff]'
                  }`}
                >
                  <svg
                    className={`w-4 h-4 ${role === 'supplier' ? 'text-[#001c70]' : 'text-[#475569]'}`}
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 22V12h6v10"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span
                    className={`text-sm font-semibold ${
                      role === 'supplier' ? 'text-[#001c70]' : 'text-[#475569]'
                    }`}
                  >
                    Proveedor
                  </span>
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" className="w-full" disabled={formLoading}>
                {formLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner size="sm" className="mr-1" />
                    Creando cuenta…
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Crear cuenta
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 12h14m0 0L12 7m5 5L12 17"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </Button>
            </div>
          </form>

          {/* Enterprise divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#c4c5d5]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs font-semibold text-[#64748b]">
                Acceso Empresarial
              </span>
            </div>
          </div>

          {/* Bottom link */}
          <p className="text-center text-sm text-[#475569]">
            ¿Ya tienes cuenta?
            <a className="text-[#001c70] font-semibold hover:underline ml-1" href="/login">
              Inicia sesión
            </a>
          </p>
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="w-full bg-white border-t border-[#e2e8f0]">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-4 max-w-7xl mx-auto gap-4">
          <p className="text-xs text-[#475569]">
            © 2025 Subastas Inversas B2B
            <span className="hidden sm:inline"> · Todos los derechos reservados.</span>
          </p>
          <nav className="flex flex-wrap justify-center items-center gap-6">
            <a className="text-xs text-[#475569] hover:text-[#001c70] transition-colors" href="#">
              Seguridad SOC 2
            </a>
            <a className="text-xs text-[#475569] hover:text-[#001c70] transition-colors" href="#">
              Política de Privacidad
            </a>
            <a className="text-xs text-[#475569] hover:text-[#001c70] transition-colors" href="#">
              Términos de Servicio
            </a>
            <a className="text-xs text-[#475569] hover:text-[#001c70] transition-colors" href="#">
              Soporte Empresarial
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}