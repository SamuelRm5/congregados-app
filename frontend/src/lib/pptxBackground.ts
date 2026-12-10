// Fondo claro y abstracto para las diapositivas, dibujado en un canvas al
// momento de exportar: así no hay que mantener un archivo de imagen y se
// puede ajustar cambiando unos pocos valores.

// 4:3 a 160 px por pulgada: nítido en un proyector sin inflar el archivo
const WIDTH = 1600;
const HEIGHT = 1200;

const BASE_TOP = '#FDFBF7';
const BASE_BOTTOM = '#F6F0E6';
const AMBER = '212, 168, 83';
const SLATE = '100, 116, 139';

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  gradient.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.35})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

// Ondas concéntricas muy tenues que nacen fuera del lienzo
function ripples(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fromRadius: number,
  count: number,
  step: number,
  alpha: number,
) {
  ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i += 1) {
    // Cada onda se desvanece un poco más que la anterior
    const a = alpha * (1 - i / (count + 1));
    ctx.strokeStyle = `rgba(${AMBER}, ${a})`;
    ctx.beginPath();
    ctx.arc(cx, cy, fromRadius + i * step, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * Devuelve el fondo como data URI JPEG. `variant` cambia el énfasis: la
 * portada lleva un haz de luz cálido; las láminas de oración dejan el centro
 * lo más limpio posible para el texto.
 */
export function createSlideBackground(variant: 'cover' | 'content'): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  base.addColorStop(0, BASE_TOP);
  base.addColorStop(1, BASE_BOTTOM);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (variant === 'cover') {
    // Haz de luz que baja hacia el título. Se pinta en capas cada vez más
    // anchas y tenues para que los bordes se difuminen en vez de cortar
    const beam = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.8);
    beam.addColorStop(0, `rgba(${AMBER}, 0.07)`);
    beam.addColorStop(1, `rgba(${AMBER}, 0)`);
    ctx.fillStyle = beam;
    for (let i = 0; i < 6; i += 1) {
      const spreadTop = WIDTH * (0.04 + i * 0.025);
      const spreadBottom = WIDTH * (0.18 + i * 0.06);
      ctx.beginPath();
      ctx.moveTo(WIDTH * 0.52 - spreadTop, 0);
      ctx.lineTo(WIDTH * 0.52 + spreadTop, 0);
      ctx.lineTo(WIDTH * 0.5 + spreadBottom, HEIGHT * 0.8);
      ctx.lineTo(WIDTH * 0.5 - spreadBottom, HEIGHT * 0.8);
      ctx.closePath();
      ctx.fill();
    }

    glow(ctx, WIDTH * 0.52, -HEIGHT * 0.05, WIDTH * 0.5, AMBER, 0.3);
    glow(ctx, -WIDTH * 0.05, HEIGHT * 1.05, WIDTH * 0.45, SLATE, 0.06);
    ripples(ctx, WIDTH * 1.02, HEIGHT * 1.08, 260, 6, 70, 0.22);
  } else {
    // Acentos en las esquinas; el centro queda limpio para el texto
    glow(ctx, WIDTH * 1.02, -HEIGHT * 0.04, WIDTH * 0.55, AMBER, 0.32);
    glow(ctx, -WIDTH * 0.06, HEIGHT * 1.06, WIDTH * 0.42, AMBER, 0.14);
    glow(ctx, WIDTH * 0.2, -HEIGHT * 0.1, WIDTH * 0.35, SLATE, 0.05);
    ripples(ctx, WIDTH * 1.06, HEIGHT * 1.12, 200, 6, 58, 0.24);
  }

  return canvas.toDataURL('image/jpeg', 0.92);
}
