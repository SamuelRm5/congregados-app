import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  EyeOff,
  Loader2,
  Pencil,
  Presentation,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import EditablePrayerText from './EditablePrayerText';
import { INCOHERENT_MARK, type Prayer } from '../../types/prayer';

const TYPE_LABELS: Record<Prayer['type'], string> = {
  THANKSGIVING: 'Agradecimiento',
  REQUEST: 'Petición',
};

const formatDate = (dateStr: string) =>
  new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Bogota',
  }).format(new Date(dateStr));

const smallButton =
  'flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-all duration-200 disabled:opacity-60';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button
      onClick={handleCopy}
      title="Copiar oración formateada"
      className={`${smallButton} ${
        copied
          ? 'bg-green-50 border-green-300 text-green-700'
          : 'bg-white border-navy/20 text-navy/60 hover:border-amber hover:text-amber'
      }`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  );
}

function FormatButton({ id, onFormatted }: { id: number; onFormatted: (p: Prayer) => void }) {
  const [loading, setLoading] = useState(false);

  const handleFormat = () => {
    setLoading(true);
    api
      .post<Prayer>(`/prayers/${id}/format`)
      .then((r) => onFormatted(r.data))
      .catch(() => toast.error('No se pudo formatear la oración'))
      .finally(() => setLoading(false));
  };

  return (
    <button
      onClick={handleFormat}
      disabled={loading}
      className={`${smallButton} bg-white border-amber/40 text-amber hover:bg-amber/5`}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Sparkles className="w-3.5 h-3.5" />
      )}
      {loading ? 'Formateando...' : 'Formatear'}
    </button>
  );
}

interface PrayerCardProps {
  prayer: Prayer;
  onUpdated: (prayer: Prayer) => void;
  onDeleted: (id: number) => void;
}

export default function PrayerCard({ prayer, onUpdated, onDeleted }: PrayerCardProps) {
  // Escribir a mano cuando la IA no formateó o no entendió el texto
  const [writingManually, setWritingManually] = useState(false);
  const [busy, setBusy] = useState(false);

  const isIncoherent = prayer.formattedBody === INCOHERENT_MARK;
  const hasEditableText = prayer.formattedBody !== null && !isIncoherent;

  const toggleExcluded = () => {
    const excluded = !prayer.excluded;
    // Cambio optimista: se revierte si el servidor falla
    onUpdated({ ...prayer, excluded });
    api.patch<Prayer>(`/prayers/${prayer.id}`, { excluded }).catch(() => {
      onUpdated(prayer);
      toast.error('No se pudo actualizar la oración');
    });
  };

  const handleDelete = () => {
    if (!window.confirm('¿Eliminar esta oración? No se puede deshacer.')) return;
    setBusy(true);
    api
      .delete(`/prayers/${prayer.id}`)
      .then(() => onDeleted(prayer.id))
      .catch(() => {
        setBusy(false);
        toast.error('No se pudo eliminar la oración');
      });
  };

  const handleSaved = (updated: Prayer) => {
    if (updated.formattedBody === null) setWritingManually(false);
    onUpdated(updated);
  };

  return (
    <Card
      className={`p-5 transition-opacity ${prayer.excluded ? 'opacity-55 bg-navy/[0.03]' : ''} ${
        busy ? 'pointer-events-none opacity-40' : ''
      }`}
    >
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Badge variant={prayer.type === 'THANKSGIVING' ? 'amber' : 'default'}>
            {TYPE_LABELS[prayer.type]}
          </Badge>
          <div className="flex items-center gap-1.5 text-xs text-navy/45">
            <Calendar className="w-3.5 h-3.5" />
            {formatDate(prayer.createdAt)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleExcluded}
            title={prayer.excluded ? 'Incluir en el PowerPoint' : 'Sacar del PowerPoint'}
            className={`${smallButton} ${
              prayer.excluded
                ? 'bg-white border-navy/20 text-navy/50 hover:border-navy/40'
                : 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
            }`}
          >
            {prayer.excluded ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Presentation className="w-3.5 h-3.5" />
            )}
            {prayer.excluded ? 'No sale en PPT' : 'Sale en PPT'}
          </button>
          <button
            onClick={handleDelete}
            title="Eliminar oración"
            aria-label="Eliminar oración"
            className={`${smallButton} bg-white border-navy/20 text-navy/50 hover:border-red-300 hover:text-red-600`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Texto que sale en el PowerPoint */}
      {hasEditableText || writingManually ? (
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <EditablePrayerText
              prayer={prayer}
              initialText={hasEditableText ? (prayer.formattedBody ?? '') : prayer.body}
              onSaved={handleSaved}
            />
          </div>
          {hasEditableText && <CopyButton text={prayer.formattedBody ?? ''} />}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {isIncoherent ? (
            <div className="flex items-center gap-2 text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-medium">Sin coherencia — revisar oración original</span>
            </div>
          ) : (
            <FormatButton id={prayer.id} onFormatted={onUpdated} />
          )}
          <button
            onClick={() => setWritingManually(true)}
            className={`${smallButton} bg-white border-navy/20 text-navy/60 hover:border-amber hover:text-amber`}
          >
            <Pencil className="w-3.5 h-3.5" />
            Escribir a mano
          </button>
        </div>
      )}

      {/* Original */}
      <div className="mt-3 pt-3 border-t border-navy/8">
        <p className="text-xs text-navy/40 mb-1">Original</p>
        <p className="text-sm text-navy/55 leading-relaxed whitespace-pre-wrap">{prayer.body}</p>
        {prayer.name && <p className="mt-2 text-xs text-navy/40 italic">— {prayer.name}</p>}
      </div>
    </Card>
  );
}
