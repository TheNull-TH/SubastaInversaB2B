import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../components/ui/Alert.tsx';
import { TurnstileWidget } from '../components/auth/TurnstileWidget.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { useAuth } from '../context/AuthContext.tsx';

export function LoginPage(): React.ReactElement {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileAttempt, setTurnstileAttempt] = useState(0);
  const turnstileEnabled = import.meta.env.VITE_TURNSTILE_ENABLED === 'true';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearError();
    try {
      const challengeToken = turnstileToken;
      setTurnstileToken(null);
      setTurnstileAttempt((attempt) => attempt + 1);
      await login({
        email,
        password,
        ...(challengeToken ? { turnstileToken: challengeToken } : {}),
      }, rememberMe);
      navigate('/', { replace: true });
    } catch {
      // The authentication context exposes the server error in the form.
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg text-neutral-900">
      <header className="border-b border-neutral-200 bg-surface px-6 py-4">
        <Link className="font-semibold text-primary-default" to="/">NexoBid</Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <section className="w-full max-w-md rounded-xl border border-neutral-200 bg-surface p-6 shadow-lg sm:p-8">
          <div className="mb-6 text-center">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-second-default">Portal empresarial</p>
            <h1 className="text-2xl font-semibold text-primary-default">Iniciar sesión</h1>
            <p className="mt-2 text-sm text-neutral-600">Accede a tus licitaciones y salas de subasta.</p>
          </div>
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && <Alert variant="danger">{error}</Alert>}
            <Input
              autoComplete="email"
              label="Correo electrónico"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
            <Input
              autoComplete="current-password"
              label="Contraseña"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            <label className="flex items-center gap-2 text-sm text-neutral-600">
              <input
                checked={rememberMe}
                className="h-4 w-4 accent-primary-default"
                onChange={(event) => setRememberMe(event.target.checked)}
                type="checkbox"
              />
              Mantener la sesión en este dispositivo
            </label>
            <TurnstileWidget
              key={turnstileAttempt}
              onTokenChange={setTurnstileToken}
              token={turnstileToken}
            />
            <Button
              className="w-full"
              disabled={isLoading || (turnstileEnabled && !turnstileToken)}
              isLoading={isLoading}
              type="submit"
            >
              Iniciar sesión
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-neutral-600">
            ¿Tu empresa aún no tiene cuenta?{' '}
            <Link className="font-semibold text-primary-default hover:underline" to="/register">Registrarse</Link>
          </p>
        </section>
      </main>
      <footer className="border-t border-neutral-200 bg-surface px-4 py-4 text-center text-xs text-neutral-500">
        Sistema de licitaciones B2B · No se realizan ofertas simuladas
      </footer>
    </div>
  );
}
