// Subtítulos: el guion hablado, troceado y repartido por palabras dentro de cada clip de voz.
import timing from './vo_timing.json';

// Texto tal y como se escucha en la locución (ortografía correcta en pantalla).
export const LINES = [
  '¡Bienvenidos a la Operación Besa y Baja Heidelberg!',
  'Son las nueve menos ocho. ¡Menuda cola! Los niños gritando y mi papá de los nervios… ¡Trabaja a las nueve!',
  'A la izquierda, el aparcamiento de gravilla. A la derecha, el besa y baja. Y allí, el paso de peatones.',
  'El primer error… El besa y… me quedo. Papá para, se baja, me acompaña a la puerta y vuelve tranquilamente. Todos esperando… ¡Menos mal que no se quedó a desayunar!',
  'Segundo error. Papá aparca sobre el paso de peatones y todos rodean el coche. ¡Las rayitas blancas no son para aparcar!',
  'Tercer error. Doble fila, con intermitentes, claro. Vienen coches de frente y los de atrás no pasan. ¡Todavía no saben volar!',
  'Cuarto error. Uno en la puerta, otro al lado y otro en el carril contrario. ¡Hala! ¡Calle cortada!',
  'Quinto error. Papá, mal aparcado, hablando con otra mamá. La cola crece y ya pasan de las nueve. ¡Papá, luego la llamas!',
  '¡Mira qué fácil es!',
  'Papá, te arrimas a la derecha, me das un besito dentro del coche, me bajo yo solita y te vas. ¡Solo diez segundos!',
  '¿Quieres acompañarme? Aparcamos en la gravilla, que hay sitio de sobra, cruzamos por el paso de peatones y nos damos un beso sin prisas.',
  'Si lo hacemos todos, llegamos todos antes. ¡Gracias, familias del Heidelberg!',
];

export type Word = {text: string; from: number; to: number}; // segundos absolutos
export type Chunk = {from: number; to: number; words: Word[]};

const pauseWeight = (w: string) => (/[.!?…]$/.test(w) ? 5 : /[,:;]$/.test(w) ? 3 : 0);

/** Parte las palabras en trozos de como mucho `maxChars`, cortando preferentemente tras puntuación. */
function split(words: string[], maxChars: number): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  const len = (a: string[]) => a.join(' ').length;
  for (const w of words) {
    if (cur.length && len([...cur, w]) > maxChars) { out.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?…]$/.test(w) && len(cur) > maxChars * 0.35) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
}

export function buildChunks(maxChars: number): Chunk[] {
  const chunks: Chunk[] = [];
  LINES.forEach((line, i) => {
    const tm = timing[i];
    const start = tm.start + tm.on, end = tm.start + tm.off;
    const words = line.split(/\s+/).filter(Boolean);
    const weights = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1 + pauseWeight(w));
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    const timed: Word[] = words.map((w, k) => {
      const from = start + ((end - start) * acc) / total;
      acc += weights[k];
      return {text: w, from, to: start + ((end - start) * acc) / total};
    });
    let k = 0;
    for (const part of split(words, maxChars)) {
      const ws = timed.slice(k, k + part.length);
      k += part.length;
      chunks.push({from: ws[0].from, to: ws[ws.length - 1].to + 0.25, words: ws});
    }
  });
  return chunks;
}
