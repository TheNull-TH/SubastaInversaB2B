import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { PublicRole } from '../types/auth.ts';

export function RegisterPage(): React.ReactElement {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuth();
  const [businessName, setBusinessName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<PublicRole>('requester');
  const [formError, setFormError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileAttempt, setTurnstileAttempt] = useState(0);
  const turnstileEnabled = import.meta.env.VITE_TURNSTILE_ENABLED === 'true';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearError();
    setFormError(null);
    const passwordLength = Array.from(password).length;
    if (passwordLength < 12 || passwordLength > 128) {
      setFormError('La contraseña debe tener entre 12 y 128 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }

    try {
      const challengeToken = turnstileToken;
      setTurnstileToken(null);
      setTurnstileAttempt((attempt) => attempt + 1);
      await register({
        businessName,
        taxId,
        companyType: role,
        fullName,
        email,
        password,
        role,
        ...(challengeToken ? { turnstileToken: challengeToken } : {}),
      });
      navigate('/login', {
        replace: true,
        state: { registered: true },
      });
    } catch {
      // The authentication context exposes the server error in the form.
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg text-neutral-900">
      <header className="border-b border-neutral-200 bg-surface px-6 py-4">
        <Link className="font-semibold text-primary-default" to="/">NexoBid</Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <section className="w-full max-w-xl rounded-xl border border-neutral-200 bg-surface p-6 shadow-lg sm:p-8">
          <div className="mb-6">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-second-default">Registro empresarial</p>
            <h1 className="text-2xl font-semibold text-primary-default">Crear cuenta</h1>
            <p className="mt-2 text-sm text-neutral-600">Elige el rol con el que esta cuenta utilizará la plataforma.</p>
          </div>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            {error && <div className="sm:col-span-2"><Alert variant="danger">{error}</Alert></div>}
            {formError && <div className="sm:col-span-2"><Alert variant="warning">{formError}</Alert></div>}
            <div className="sm:col-span-2">
              <Input
                autoComplete="organization"
                label="Nombre de la empresa"
                onChange={(event) => setBusinessName(event.target.value)}
                required
                value={businessName}
              />
            </div>
            <Input
              autoComplete="off"
              label="RUC / identificador fiscal"
              onChange={(event) => setTaxId(event.target.value)}
              required
              value={taxId}
            />
            <label className="block text-sm font-medium text-neutral-700">
              Rol
              <select
                className="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                onChange={(event) => setRole(event.target.value as PublicRole)}
                value={role}
              >
                <option value="requester">Solicitante</option>
                <option value="supplier">Proveedor</option>
              </select>
            </label>
            <Input
              autoComplete="name"
              label="Nombre completo"
              onChange={(event) => setFullName(event.target.value)}
              required
              value={fullName}
            />
            <Input
              autoComplete="email"
              label="Correo electrónico"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
            <Input
              autoComplete="new-password"
              label="Contraseña"
              onChange={(event) => setPassword(event.target.value)}
              helperText="Usa entre 12 y 128 caracteres."
              minLength={12}
              required
              type="password"
              value={password}
            />
            <Input
              autoComplete="new-password"
              label="Confirmar contraseña"
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
            <div className="sm:col-span-2">
              <TurnstileWidget
                key={turnstileAttempt}
                onTokenChange={setTurnstileToken}
                token={turnstileToken}
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                className="w-full"
                disabled={isLoading || (turnstileEnabled && !turnstileToken)}
                isLoading={isLoading}
                type="submit"
              >
                Crear cuenta
              </Button>
            </div>
          </form>
          <p className="mt-6 text-center text-sm text-neutral-600">
            ¿Ya tienes una cuenta?{' '}
            <Link className="font-semibold text-primary-default hover:underline" to="/login">Iniciar sesión</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
