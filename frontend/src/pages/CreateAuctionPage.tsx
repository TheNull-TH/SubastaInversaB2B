import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { api } from '../services/api.ts';
import { getErrorMessage } from '../utils/errors.ts';
import { parseMajorCurrency } from '../utils/money.ts';

export function CreateAuctionPage(): React.ReactElement {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ceilingPrice, setCeilingPrice] = useState('');
  const [minimumDecrement, setMinimumDecrement] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const ceilingPriceMinor = parseMajorCurrency(ceilingPrice, 'PEN');
    const minimumDecrementMinor = parseMajorCurrency(minimumDecrement, 'PEN');
    if (ceilingPriceMinor === null || minimumDecrementMinor === null) {
      setError('El presupuesto y el decremento deben ser importes positivos válidos.');
      return;
    }

    setLoading(true);
    try {
      const auction = await api.createAuction({
        title,
        description,
        ceilingPriceMinor,
        minimumDecrementMinor,
        currencyCode: 'PEN',
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      });
      navigate(`/auctions/${auction.id}`, { replace: true });
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'No se pudo crear la licitación.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Crear licitación">
      <form className="mx-auto max-w-3xl space-y-6" onSubmit={handleSubmit}>
        {error && <Alert variant="danger">{error}</Alert>}
        <section className="space-y-4 rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-lg font-semibold">Necesidad empresarial</h2>
            <p className="mt-1 text-sm text-neutral-600">Define el requerimiento y las fechas. Los importes se guardan en céntimos PEN.</p>
          </div>
          <Input
            label="Título"
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />
          <label className="block text-sm font-medium text-neutral-700">
            Descripción
            <textarea
              className="mt-1 block min-h-28 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2"
              maxLength={5000}
              onChange={(event) => setDescription(event.target.value)}
              required
              value={description}
            />
          </label>
        </section>

        <section className="space-y-4 rounded-xl border border-neutral-200 bg-surface p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-lg font-semibold">Condiciones de subasta</h2>
            <p className="mt-1 text-sm text-neutral-600">La puja mínima y el presupuesto se validan también en el servidor.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Presupuesto máximo (PEN)"
              min="0.01"
              onChange={(event) => setCeilingPrice(event.target.value)}
              required
              step="0.01"
              type="number"
              value={ceilingPrice}
            />
            <Input
              label="Decremento mínimo (PEN)"
              min="0.01"
              onChange={(event) => setMinimumDecrement(event.target.value)}
              required
              step="0.01"
              type="number"
              value={minimumDecrement}
            />
            <Input
              label="Fecha y hora de inicio"
              onChange={(event) => setStartsAt(event.target.value)}
              required
              type="datetime-local"
              value={startsAt}
            />
            <Input
              label="Fecha y hora de cierre"
              onChange={(event) => setEndsAt(event.target.value)}
              required
              type="datetime-local"
              value={endsAt}
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <Button onClick={() => navigate('/auctions')} type="button" variant="secondary">
            Cancelar
          </Button>
          <Button disabled={loading} isLoading={loading} type="submit">
            Crear licitación
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
