import { useEffect, useRef, useState } from 'react';
import { Alert } from '../ui/Alert.tsx';

interface TurnstileOptions {
  sitekey: string;
  theme: 'light';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.defer = true;
    script.src = TURNSTILE_SCRIPT_URL;
    script.onload = () => window.turnstile
      ? resolve()
      : reject(new Error('Turnstile did not initialize'));
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.append(script);
  });

  return turnstileScriptPromise;
}

export function TurnstileWidget({
  onTokenChange,
  token,
}: {
  onTokenChange: (token: string | null) => void;
  token: string | null;
}): React.ReactElement | null {
  const enabled = import.meta.env.VITE_TURNSTILE_ENABLED === 'true';
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? '';
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    onTokenChange(null);
    setError(null);
    setLoading(true);
    if (!siteKey) {
      setError('La verificación de seguridad no está configurada.');
      setLoading(false);
      return;
    }

    let disposed = false;
    let widgetId: string | null = null;
    void loadTurnstileScript()
      .then(() => {
        if (disposed || !containerRef.current || !window.turnstile) {
          return;
        }

        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          callback: (challengeToken) => {
            if (!disposed) {
              setError(null);
              onTokenChange(challengeToken);
            }
          },
          'expired-callback': () => {
            if (!disposed) onTokenChange(null);
          },
          'error-callback': () => {
            if (!disposed) {
              onTokenChange(null);
              setError('No se pudo completar la verificación. Inténtalo de nuevo.');
            }
          },
        });
        setLoading(false);
      })
      .catch(() => {
        if (!disposed) {
          setError('No se pudo cargar la verificación de seguridad.');
          setLoading(false);
        }
      });

    return () => {
      disposed = true;
      if (widgetId) window.turnstile?.remove(widgetId);
      onTokenChange(null);
    };
  }, [enabled, onTokenChange, siteKey]);

  if (!enabled) {
    return null;
  }

  return (
    <div className="space-y-2">
      {error && <Alert variant="warning">{error}</Alert>}
      {siteKey && <div className="min-h-[65px]" ref={containerRef} />}
      {!error && (
        <>
          <p aria-live="polite" className="text-xs text-neutral-500" role="status">
            {token
              ? 'Verificación completada.'
              : loading
                ? 'Cargando verificación de seguridad…'
                : 'Completa la verificación de seguridad.'}
          </p>
        </>
      )}
    </div>
  );
}
