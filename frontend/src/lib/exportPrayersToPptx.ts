import pptxgen from 'pptxgenjs';
import { createSlideBackground } from './pptxBackground';

export interface PrayerForPptx {
  id: number;
  type: 'THANKSGIVING' | 'REQUEST';
  body: string;
  formattedBody?: string | null;
  name?: string | null;
  createdAt: string;
}

// ==========================================
// CONFIGURACIÓN GLOBAL DE LA PRESENTACIÓN
// ==========================================
const SLIDE_LAYOUT = 'LAYOUT_4x3' as const;
const SLIDE_W = 10; // Pulgadas (4:3)
const SLIDE_H = 7.5;

// Fuentes presentes en Windows y Mac con Office: el archivo se abre en el
// computador de la proyección, que puede no tener fuentes web instaladas
const FONT_TITLE = 'Georgia';
const FONT_BODY = 'Calibri';

const COLOR_TEXT = '1E293B'; // Navy
const COLOR_MUTED = '64748B'; // Slate
const COLOR_ACCENT = 'D4A853'; // Ámbar

const FONT_SIZE_BODY = 34; // Tamaño máximo del texto de las oraciones
const FONT_SIZE_BODY_MIN = 20; // Mínimo absoluto (solo para grupos de 1 o 2)
const FONT_SIZE_COMFORT = 26; // Con 3 oraciones no se baja de aquí: si no, van 2

// Área de texto: márgenes amplios, sin tarjetas
const MARGIN_X = 0.85;
const TEXT_W = SLIDE_W - MARGIN_X * 2;
const CONTENT_TOP = 0.65;
const CONTENT_BOTTOM = SLIDE_H - 0.65;
const CONTENT_H = CONTENT_BOTTOM - CONTENT_TOP;

// Separación entre oraciones: crece con el espacio libre hasta GAP_MAX
const GAP_MIN = 0.45;
const GAP_MAX = 0.9;
const SEPARATOR_W = 0.55;
const SEPARATOR_OFFSET = 0.12;

const TARGET_PER_SLIDE = 3;

// Métricas aproximadas de texto. CHAR_WIDTH_RATIO es algo generoso para
// Calibri (~0.42 real) y absorbe el corte por palabras completas.
const CHAR_WIDTH_RATIO = 0.45;
const LINE_HEIGHT_RATIO = 1.2;
const PARAGRAPH_GAP = 0.08;
// Margen interno del cuadro de texto de PowerPoint (arriba + abajo)
const TEXT_BOX_PAD = 0.1;

function getPrayerText(prayer: PrayerForPptx): string {
  if (prayer.formattedBody && prayer.formattedBody !== 'SIN COHERENCIA') {
    return prayer.formattedBody;
  }
  return prayer.body;
}

/** Alto estimado (en pulgadas) del cuadro que ocupa un texto. */
function measureTextHeight(text: string, fontSize: number): number {
  const charsPerLine = Math.max(
    12,
    Math.floor((TEXT_W * 72) / (fontSize * CHAR_WIDTH_RATIO)),
  );
  const lineHeight = (fontSize * LINE_HEIGHT_RATIO) / 72;
  const paragraphs = text.split(/\r?\n/);

  let lines = 0;
  for (const paragraph of paragraphs) {
    lines += Math.max(1, Math.ceil(paragraph.trim().length / charsPerLine));
  }

  return lines * lineHeight + (paragraphs.length - 1) * PARAGRAPH_GAP + TEXT_BOX_PAD;
}

/** Alto total de un grupo de textos con la separación mínima. */
function measureGroupHeight(texts: string[], fontSize: number): number {
  const blocks = texts.reduce((sum, text) => sum + measureTextHeight(text, fontSize), 0);
  return blocks + GAP_MIN * (texts.length - 1);
}

/**
 * Mayor tamaño de fuente (entre FONT_SIZE_BODY y FONT_SIZE_BODY_MIN) con el que
 * el grupo completo cabe en la diapositiva. Devuelve null si ni al mínimo cabe.
 */
function fitFontSizeForGroup(texts: string[]): number | null {
  for (let fontSize = FONT_SIZE_BODY; fontSize >= FONT_SIZE_BODY_MIN; fontSize -= 1) {
    if (measureGroupHeight(texts, fontSize) <= CONTENT_H) return fontSize;
  }
  return null;
}

/** Fuente definitiva de una diapositiva: la que quepa, o el mínimo como último recurso. */
function resolveSlideFontSize(texts: string[]): number {
  return fitFontSizeForGroup(texts) ?? FONT_SIZE_BODY_MIN;
}

/**
 * Agrupa las oraciones por diapositiva con esta prioridad:
 * 1. 3 oraciones por lámina (objetivo), siempre que la letra no baje de
 *    FONT_SIZE_COMFORT.
 * 2. 2 si las 3 solo caben con una letra demasiado pequeña.
 * 3. 1 solo cuando no queda ninguna otra oración para acompañarla (o cuando dos
 *    juntas no caben de ninguna forma).
 * Además nunca deja una oración huérfana al final: si el corte dejaría una sola
 * en la última lámina, reparte (p. ej. 4 restantes → 2 + 2 en vez de 3 + 1).
 */
function groupPrayersForSlides(prayers: PrayerForPptx[]): PrayerForPptx[][] {
  const slides: PrayerForPptx[][] = [];
  let index = 0;

  while (index < prayers.length) {
    const remaining = prayers.length - index;
    // Solo se reparte para evitar huérfanas si el grupo sigue teniendo 2+ (nunca
    // se baja a 1 por esta regla: una lámina sola es siempre el último recurso).
    const avoidOrphan = (n: number) => (n >= 3 && remaining - n === 1 ? n - 1 : n);

    let size = avoidOrphan(Math.min(TARGET_PER_SLIDE, remaining));

    while (size > 1) {
      const texts = prayers.slice(index, index + size).map(getPrayerText);
      const fontSize = fitFontSizeForGroup(texts);
      const minAllowed = size >= 3 ? FONT_SIZE_COMFORT : FONT_SIZE_BODY_MIN;
      if (fontSize !== null && fontSize >= minAllowed) break;
      size = avoidOrphan(size - 1);
    }

    slides.push(prayers.slice(index, index + size));
    index += size;
  }

  return slides;
}

/**
 * Posición vertical de cada bloque: el espacio libre se reparte primero
 * agrandando la separación (hasta GAP_MAX) y el resto centra el grupo.
 */
function layoutSlideBlocks(
  texts: string[],
  fontSize: number,
): { heights: number[]; tops: number[]; gap: number } {
  const heights = texts.map((text) => measureTextHeight(text, fontSize));
  const totalText = heights.reduce((sum, h) => sum + h, 0);
  const gapsCount = texts.length - 1;

  let gap = GAP_MIN;
  let scale = 1;
  const free = CONTENT_H - totalText;

  if (free < GAP_MIN * gapsCount) {
    // No cabe ni al mínimo de fuente: se comprime y PowerPoint encoge el
    // texto sobrante (`fit: 'shrink'`)
    scale = (CONTENT_H - GAP_MIN * gapsCount) / totalText;
  } else if (gapsCount > 0) {
    gap = Math.min(GAP_MAX, free / (gapsCount + 2));
  }

  const scaled = heights.map((h) => h * scale);
  const used = scaled.reduce((sum, h) => sum + h, 0) + gap * gapsCount;
  let y = CONTENT_TOP + Math.max(0, (CONTENT_H - used) / 2);

  const tops = scaled.map((h) => {
    const top = y;
    y += h + gap;
    return top;
  });

  return { heights: scaled, tops, gap };
}

const formatCoverDate = (prayers: PrayerForPptx[]): string => {
  // Llegan en orden de creación: la fecha de portada es la de la más reciente
  const date = prayers.length > 0 ? new Date(prayers[prayers.length - 1].createdAt) : new Date();
  return new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Bogota',
  }).format(date);
};

const MASTER_COVER = 'COVER';
const MASTER_PRAYERS = 'PRAYERS';

// El fondo va en un master para que la imagen se guarde una sola vez en el
// archivo, sin importar cuántas láminas haya
function defineMasters(pptx: pptxgen) {
  const fallback = { color: 'FBF8F3' };
  const cover = createSlideBackground('cover');
  const content = createSlideBackground('content');
  pptx.defineSlideMaster({
    title: MASTER_COVER,
    background: cover ? { data: cover } : fallback,
  });
  pptx.defineSlideMaster({
    title: MASTER_PRAYERS,
    background: content ? { data: content } : fallback,
  });
}

function addCoverSlide(pptx: pptxgen, subtitle: string) {
  const slide = pptx.addSlide({ masterName: MASTER_COVER });

  const kickerY = 2.35;
  // Líneas finas a ambos lados de "REUNIÓN DE"
  for (const x of [2.15, 6.65]) {
    slide.addShape(pptx.ShapeType.line, {
      x,
      y: kickerY + 0.25,
      w: 1.2,
      h: 0,
      line: { color: COLOR_ACCENT, width: 1.25 },
    });
  }

  slide.addText('REUNIÓN DE', {
    x: 3.35,
    y: kickerY,
    w: 3.3,
    h: 0.5,
    align: 'center',
    valign: 'middle',
    fontFace: FONT_BODY,
    fontSize: 20,
    charSpacing: 6,
    color: COLOR_MUTED,
  });

  slide.addText('Oración', {
    x: 0.5,
    y: 2.85,
    w: SLIDE_W - 1,
    h: 1.5,
    align: 'center',
    valign: 'middle',
    fontFace: FONT_TITLE,
    fontSize: 72,
    color: COLOR_TEXT,
  });

  slide.addShape(pptx.ShapeType.line, {
    x: (SLIDE_W - 0.9) / 2,
    y: 4.55,
    w: 0.9,
    h: 0,
    line: { color: COLOR_ACCENT, width: 2 },
  });

  slide.addText(subtitle, {
    x: 0.8,
    y: 4.75,
    w: SLIDE_W - 1.6,
    h: 0.5,
    align: 'center',
    valign: 'middle',
    fontFace: FONT_BODY,
    fontSize: 18,
    color: COLOR_MUTED,
  });

  slide.addText('CONGREGADOS', {
    x: 0.8,
    y: SLIDE_H - 0.95,
    w: SLIDE_W - 1.6,
    h: 0.4,
    align: 'center',
    valign: 'middle',
    fontFace: FONT_BODY,
    fontSize: 11,
    charSpacing: 4,
    color: COLOR_MUTED,
  });
}

function addPrayersSlide(pptx: pptxgen, prayers: PrayerForPptx[]) {
  const slide = pptx.addSlide({ masterName: MASTER_PRAYERS });

  const texts = prayers.map(getPrayerText);
  // Fuente uniforme en la diapositiva: la mayor con la que quepa todo el grupo
  const fontSize = resolveSlideFontSize(texts);
  const { heights, tops, gap } = layoutSlideBlocks(texts, fontSize);

  texts.forEach((text, idx) => {
    if (idx > 0) {
      // Trazo corto en ámbar a mitad de la separación, alineado con el texto
      slide.addShape(pptx.ShapeType.line, {
        x: MARGIN_X + 0.05,
        // El cuadro de texto deja aire arriba (margen interno + interlineado):
        // se baja un poco el trazo para que se vea centrado entre oraciones
        y: tops[idx] - gap / 2 + SEPARATOR_OFFSET,
        w: SEPARATOR_W,
        h: 0,
        line: { color: COLOR_ACCENT, width: 1.75 },
      });
    }

    slide.addText(text, {
      x: MARGIN_X,
      y: tops[idx],
      w: TEXT_W,
      h: heights[idx],
      fontFace: FONT_BODY,
      fontSize,
      color: COLOR_TEXT,
      align: 'left',
      valign: 'top',
      lineSpacingMultiple: 1.05,
      wrap: true,
      fit: 'shrink',
    });
  });
}

export async function generatePrayersPptx(
  prayers: PrayerForPptx[],
  subtitleFilter?: string,
): Promise<void> {
  const pptx = new pptxgen();
  pptx.layout = SLIDE_LAYOUT;

  defineMasters(pptx);

  const dateLabel = formatCoverDate(prayers);
  addCoverSlide(pptx, subtitleFilter ? `${dateLabel} — ${subtitleFilter}` : dateLabel);

  for (const group of groupPrayersForSlides(prayers)) {
    addPrayersSlide(pptx, group);
  }

  const fileName = `oraciones-${new Date().toISOString().split('T')[0]}.pptx`;
  await pptx.writeFile({ fileName });
}
