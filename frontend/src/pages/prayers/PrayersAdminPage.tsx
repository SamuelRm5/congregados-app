import { useCallback, useEffect, useState } from 'react';
import { Heart, Filter, ChevronLeft, ChevronRight, Loader2, Presentation } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import PrayerCard from '../../components/prayers/PrayerCard';
import DeleteOldPrayers from '../../components/prayers/DeleteOldPrayers';
import { generatePrayersPptx } from '../../lib/exportPrayersToPptx';
import type { Prayer, PrayersResponse } from '../../types/prayer';

const LIMIT = 20;

export default function PrayersAdminPage() {
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const fetchPrayers = useCallback(() => {
    setLoading(true);
    const params: Record<string, string | number> = { page, limit: LIMIT };
    if (from) params.from = from;
    if (to) params.to = to;
    if (typeFilter) params.type = typeFilter;

    api
      .get<PrayersResponse>('/prayers', { params })
      .then((r) => {
        setPrayers(r.data.data);
        setTotal(r.data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, from, to, typeFilter]);

  useEffect(() => {
    fetchPrayers();
  }, [fetchPrayers]);

  const handleUpdated = useCallback((updated: Prayer) => {
    setPrayers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }, []);

  const handleDeleted = useCallback((id: number) => {
    setPrayers((prev) => prev.filter((p) => p.id !== id));
    setTotal((prev) => prev - 1);
  }, []);

  const handleExportPptx = async () => {
    if (total === 0) {
      toast.error('No hay oraciones para exportar');
      return;
    }

    setExporting(true);
    const toastId = toast.loading('Generando presentación de PowerPoint...');

    try {
      // Fetch all prayers matching current filters (limit = 1000 to get everything in one request)
      const params: Record<string, string | number> = { page: 1, limit: 1000 };
      if (from) params.from = from;
      if (to) params.to = to;
      if (typeFilter) params.type = typeFilter;

      const res = await api.get<PrayersResponse>('/prayers', { params });
      // Ya vienen en orden de llegada; solo se quitan las marcadas para no salir
      const allMatchingPrayers = res.data.data.filter((p) => !p.excluded);

      if (allMatchingPrayers.length === 0) {
        toast.dismiss(toastId);
        toast.error('No hay oraciones incluidas con los filtros actuales');
        setExporting(false);
        return;
      }

      let subtitleDesc = '';
      if (typeFilter === 'REQUEST') subtitleDesc = 'Peticiones';
      else if (typeFilter === 'THANKSGIVING') subtitleDesc = 'Agradecimientos';
      if (from && to) subtitleDesc += subtitleDesc ? ` (${from} a ${to})` : `${from} a ${to}`;

      await generatePrayersPptx(allMatchingPrayers, subtitleDesc);

      toast.dismiss(toastId);
      toast.success('¡Presentación de PowerPoint generada con éxito!');
    } catch (err) {
      console.error(err);
      toast.dismiss(toastId);
      toast.error('Error al generar la presentación de PowerPoint');
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);
  const hasFilters = from || to || typeFilter;

  // Tras un borrado masivo la página actual puede quedar vacía: se vuelve a la primera
  const handleBulkDeleted = () => {
    if (page === 1) fetchPrayers();
    else setPage(1);
  };

  const clearFilters = () => {
    setFrom('');
    setTo('');
    setTypeFilter('');
    setPage(1);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-navy">Oraciones</h1>
          <p className="text-navy/50 text-sm mt-1">
            {total} oración{total !== 1 ? 'es' : ''} recibida{total !== 1 ? 's' : ''}
          </p>
        </div>
        <Button
          onClick={handleExportPptx}
          disabled={exporting || total === 0}
          className="flex items-center gap-2 bg-amber hover:bg-amber-light text-navy font-medium shadow-sm"
        >
          {exporting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generando PPTX...
            </>
          ) : (
            <>
              <Presentation className="w-4 h-4" />
              Generar PowerPoint
            </>
          )}
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-navy/50" />
          <span className="text-sm font-medium text-navy/60">Filtros</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="text-xs text-navy/50 block mb-1">Desde</label>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-navy/20 px-3 py-2 text-sm bg-white text-navy focus:outline-none focus:ring-2 focus:ring-amber focus:border-transparent"
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-navy/50 block mb-1">Hasta</label>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-navy/20 px-3 py-2 text-sm bg-white text-navy focus:outline-none focus:ring-2 focus:ring-amber focus:border-transparent"
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-navy/50 block mb-1">Tipo</label>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-navy/20 px-3 py-2 text-sm bg-white text-navy focus:outline-none focus:ring-2 focus:ring-amber focus:border-transparent"
            >
              <option value="">Todos</option>
              <option value="REQUEST">Petición</option>
              <option value="THANKSGIVING">Agradecimiento</option>
            </select>
          </div>
          {hasFilters && (
            <div className="flex items-end">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Limpiar
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : prayers.length === 0 ? (
        <div className="text-center py-20 text-navy/40">
          <Heart className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="font-medium text-lg">No hay oraciones</p>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-amber hover:underline mt-2"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {prayers.map((prayer) => (
              <PrayerCard
                key={prayer.id}
                prayer={prayer}
                onUpdated={handleUpdated}
                onDeleted={handleDeleted}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </Button>
              <span className="text-sm text-navy/60">
                Página {page} de {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <DeleteOldPrayers onDeleted={handleBulkDeleted} />
    </div>
  );
}
