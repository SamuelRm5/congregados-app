import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import type { Prayer } from '../../types/prayer';

const SAVE_DELAY_MS = 800;

type SaveStatus = 'idle' | 'saving' | 'saved';

interface EditablePrayerTextProps {
  prayer: Prayer;
  // Texto con el que arranca el editor (puede diferir de lo guardado al escribir a mano)
  initialText: string;
  onSaved: (prayer: Prayer) => void;
}

export default function EditablePrayerText({
  prayer,
  initialText,
  onSaved,
}: EditablePrayerTextProps) {
  const prayerId = prayer.id;
  const [draft, setDraft] = useState(initialText);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef(prayer.formattedBody ?? '');
  const draftRef = useRef(initialText);
  const onSavedRef = useRef(onSaved);

  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  const save = useCallback(
    (text: string) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (text.trim() === lastSavedRef.current.trim()) return;

      lastSavedRef.current = text;
      setStatus('saving');
      api
        .patch<Prayer>(`/prayers/${prayerId}`, { formattedBody: text })
        .then((r) => {
          setStatus('saved');
          onSavedRef.current(r.data);
        })
        .catch(() => {
          // Se olvida lo "guardado" para que el próximo cambio o blur reintente
          lastSavedRef.current = '';
          setStatus('idle');
          toast.error('No se pudo guardar el cambio');
        });
    },
    [prayerId],
  );

  // Si se sale de la página con un guardado pendiente, se envía de inmediato
  useEffect(
    () => () => {
      if (timerRef.current) save(draftRef.current);
    },
    [save],
  );

  // El textarea crece con el contenido para que se lea como texto normal
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  const handleChange = (value: string) => {
    setDraft(value);
    draftRef.current = value;
    setStatus('idle');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    // Vaciar el campo solo se guarda al salir de él: mientras se reescribe,
    // un guardado vacío haría desaparecer el editor
    if (value.trim() === '') return;
    timerRef.current = setTimeout(() => save(value), SAVE_DELAY_MS);
  };

  return (
    <div>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={() => save(draft)}
        rows={1}
        maxLength={2000}
        aria-label="Texto de la oración para el PowerPoint"
        className="w-full resize-none overflow-hidden bg-transparent text-navy leading-relaxed rounded-lg px-2 py-1 -mx-2 border border-transparent hover:border-navy/15 focus:border-amber focus:bg-cream/40 focus:outline-none transition-colors"
      />
      <div className="h-4 text-[11px] text-navy/40 flex items-center gap-1">
        {status === 'saving' && (
          <>
            <Loader2 className="w-3 h-3 animate-spin" />
            Guardando...
          </>
        )}
        {status === 'saved' && (
          <>
            <Check className="w-3 h-3 text-green-600" />
            Guardado
          </>
        )}
      </div>
    </div>
  );
}
