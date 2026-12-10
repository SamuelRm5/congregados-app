import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import Card from '../ui/Card';
import type { PrayersResponse } from '../../types/prayer';

const formatDay = (date: string) =>
  new Intl.DateTimeFormat('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

export default function DeleteOldPrayers({ onDeleted }: { onDeleted: () => void }) {
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!date) return;
    setLoading(true);
    try {
      // Se cuenta primero con el mismo criterio del borrado para que la
      // confirmación diga exactamente cuántas se van a perder
      const { data } = await api.get<PrayersResponse>('/prayers', {
        params: { to: date, limit: 1 },
      });
      if (data.total === 0) {
        toast.info('No hay oraciones hasta esa fecha');
        return;
      }
      const confirmed = window.confirm(
        `Se eliminarán ${data.total} oración${data.total !== 1 ? 'es' : ''} del ${formatDay(date)} hacia atrás. No se puede deshacer.`,
      );
      if (!confirmed) return;

      const res = await api.delete<{ deleted: number }>('/prayers', {
        params: { before: date },
      });
      toast.success(
        `${res.data.deleted} oración${res.data.deleted !== 1 ? 'es' : ''} eliminada${res.data.deleted !== 1 ? 's' : ''}`,
      );
      setDate('');
      onDeleted();
    } catch {
      toast.error('No se pudieron eliminar las oraciones');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-4 mt-10 border-red-200">
      <p className="text-sm font-medium text-navy/70 mb-1">Eliminar oraciones antiguas</p>
      <p className="text-xs text-navy/45 mb-3">
        Borra todas las oraciones del día elegido hacia atrás, incluido ese día.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Fecha límite"
          className="flex-1 rounded-lg border border-navy/20 px-3 py-2 text-sm bg-white text-navy focus:outline-none focus:ring-2 focus:ring-red-300 focus:border-transparent"
        />
        <button
          onClick={handleDelete}
          disabled={!date || loading}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-red-300 text-red-600 bg-white hover:bg-red-50 transition-colors disabled:opacity-50 disabled:hover:bg-white"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Eliminar hasta esta fecha
        </button>
      </div>
    </Card>
  );
}
