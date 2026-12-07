/**
 * Señales del bicho de taller.
 *
 * Es un bus mínimo, sin estado global de React: cualquier vista avisa que pasó
 * algo y el personaje decide cómo reaccionar. Si no hay ningún bicho montado
 * (por ejemplo, en una vista que no sea el shell), las señales se descartan.
 *
 * Regla de la casa: el bicho reacciona, no toca la interfaz. Una señal nunca
 * abre paneles, cambia el foco ni dispara acciones.
 */

export type BugMood = 'idle' | 'curious' | 'happy' | 'alert' | 'talk';

export type BugSignal = {
  id: number;
  mood: Exclude<BugMood, 'idle'>;
  /** Texto breve para la burbuja. Sin nota, el bicho solo hace el gesto. */
  note?: string;
  /** Cuánto dura el gesto antes de volver a idle, en milisegundos. */
  ttl: number;
};

type BugListener = (signal: BugSignal) => void;

const listeners = new Set<BugListener>();
let sequence = 0;

/**
 * Avisa un gesto. La nota es opcional: usarla solo para momentos que valen la
 * pena (cobro, copia, error). El resto se entiende por el movimiento.
 */
export function signalBug(
  mood: BugSignal['mood'],
  note?: string,
  ttl = 1800,
): void {
  sequence += 1;
  const signal: BugSignal = { id: sequence, mood, note, ttl };

  for (const listener of listeners) listener(signal);
}

export function onBugSignal(listener: BugListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
