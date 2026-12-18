import { useCallback, useEffect, useRef, useState } from 'react';
import {
  assistantStatusApi,
  chatApi,
  type AssistantMode,
  type AssistantStatusResponse,
} from './api';
import { answerFor, type FerrobotReply } from './ferrobot';

export type FerrobotTurn =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'ferrobot'; reply: FerrobotReply };

/** La consulta es local, pero un salto instantáneo no se lee como una consulta. */
const THINKING_MS = 320;

export function useFerrobot(
  online: boolean,
  panelOpen: boolean,
  aiMode: AssistantMode = 'online',
) {
  const [turns, setTurns] = useState<FerrobotTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null);

  const nextId = useRef(1);
  const timer = useRef<number | null>(null);
  const busy = useRef(false);
  const requestGen = useRef(0);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!online || !panelOpen) return;
    let cancelled = false;
    assistantStatusApi()
      .then((res) => {
        if (!cancelled) setStatus(res);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      });
    return () => {
      cancelled = true;
    };
  }, [online, panelOpen, aiMode]);

  const clear = useCallback(() => {
    requestGen.current += 1;
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    busy.current = false;
    setThinking(false);
    setDraft('');
    setTurns([]);
  }, []);

  const send = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value || busy.current) return;

      const gen = ++requestGen.current;
      busy.current = true;
      setDraft('');
      setThinking(true);
      setTurns((previous) => [
        ...previous,
        { id: nextId.current++, role: 'user', text: value },
      ]);

      if (!online) {
        timer.current = window.setTimeout(() => {
          if (requestGen.current !== gen) return;
          const reply = answerFor(value);
          setTurns((previous) => [
            ...previous,
            { id: nextId.current++, role: 'ferrobot', reply },
          ]);
          setThinking(false);
          busy.current = false;
          timer.current = null;
        }, THINKING_MS);
        return;
      }

      chatApi(value, undefined, aiMode)
        .then((res) => {
          if (requestGen.current !== gen) return;
          const reply: FerrobotReply = {
            lead: res.respuesta,
            cards: res.productos.slice(0, 5).map((item) => ({
              productId: String(item.id_producto),
              variantId: String(item.id_variante),
            })),
          };
          setTurns((previous) => [
            ...previous,
            { id: nextId.current++, role: 'ferrobot', reply },
          ]);
        })
        .catch((err) => {
          if (requestGen.current !== gen) return;
          const msg =
            err instanceof Error
              ? err.message
              : 'No se pudo consultar al servidor.';
          setTurns((previous) => [
            ...previous,
            {
              id: nextId.current++,
              role: 'ferrobot',
              reply: {
                lead: msg,
                note: 'Verificá la conexión con el backend o intentá nuevamente.',
              },
            },
          ]);
        })
        .finally(() => {
          if (requestGen.current !== gen) return;
          setThinking(false);
          busy.current = false;
        });
    },
    [online, aiMode],
  );

  return { turns, thinking, draft, setDraft, send, clear, status };
}
