import { useEffect, useMemo, useRef, type FormEvent } from 'react';
import s from './FerrobotPanel.module.css';
import { products as mockProducts, type Product, type Variant } from '../data/catalog';
import type { AssistantMode } from '../lib/api';
import {
  ferrobotIntro,
  suggestions,
  type FerrobotCard,
  type FerrobotChoice,
  type FerrobotReply,
} from '../lib/ferrobot';
import { count, money } from '../lib/format';
import { stockState } from '../lib/search';
import { useFerrobot, type FerrobotTurn } from '../lib/useFerrobot';

type FerrobotPanelProps = {
  open: boolean;
  online: boolean;
  aiMode?: AssistantMode;
  togglingAiMode?: boolean;
  onChangeAiMode?: (mode: AssistantMode) => void;
  catalog?: Product[];
  pendingQuery?: { id: number; text: string } | null;
  onClose: () => void;
  onReveal: (productId: string, variantId: string) => void;
};

/**
 * Ferrobot es una herramienta de mostrador, no un personaje.
 * Panel no modal: se puede seguir mirando el catálogo y la nota de venta.
 * Sin burbujas, sin emojis, sin mascota. La conversación es un registro.
 */
export function FerrobotPanel({
  open,
  online,
  aiMode = 'online',
  togglingAiMode = false,
  onChangeAiMode,
  catalog = mockProducts,
  pendingQuery = null,
  onClose,
  onReveal,
}: FerrobotPanelProps) {
  const { turns, thinking, draft, setDraft, send, clear, status } = useFerrobot(
    online,
    open,
    aiMode,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const lastPendingIdRef = useRef(0);

  const variantIndex = useMemo(() => {
    const map = new Map<string, { product: Product; variant: Variant }>();
    for (const product of catalog) {
      for (const variant of product.variants) {
        map.set(variant.id, { product, variant });
      }
    }
    return map;
  }, [catalog]);

  const statusTone = !online
    ? 'ok'
    : aiMode === 'offline'
      ? status?.provider === 'offline'
        ? 'warn'
        : 'ok'
      : status?.provider === 'groq' || status?.provider === 'ollama'
        ? 'ok'
        : status?.provider === 'offline'
          ? 'warn'
          : 'neutral';

  const statusLabel = !online
    ? `Catálogo local · ${catalog.length} productos`
    : aiMode === 'offline'
      ? status?.provider === 'offline'
        ? `Offline · IA sin conexión · ${catalog.length} productos`
        : `Offline · Ollama local · ${catalog.length} productos`
      : status?.provider === 'groq'
        ? `Groq nube · ${catalog.length} productos`
        : status?.provider === 'ollama'
          ? `Ollama local · ${catalog.length} productos`
          : status?.provider === 'offline'
            ? `IA Offline · ${catalog.length} productos`
            : `Servidor conectado · ${catalog.length} productos`;

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !pendingQuery || pendingQuery.id === lastPendingIdRef.current) return;
    lastPendingIdRef.current = pendingQuery.id;
    send(pendingQuery.text);
  }, [open, pendingQuery, send]);

  /* El registro se queda abajo, como una libreta que se sigue escribiendo. */
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, thinking]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  return (
    <aside
      id="ferrobot"
      className={s.panel}
      data-open={open}
      inert={!open}
      aria-labelledby="ferrobot-title"
      onKeyDown={(event) => {
        /* Cierra desde cualquier control del panel, no solo desde el campo. */
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <header className={s.head}>
        <div className={s.headTop}>
          <div className={s.headText}>
            <p className={s.kicker}>Copiloto IA · Mostrador</p>
            <h2 className={s.title} id="ferrobot-title">
              Ferrobot
            </h2>
            <p className={s.status} data-tone={statusTone}>
              <span className={s.statusDot} aria-hidden="true" />
              {statusLabel}
            </p>
          </div>

          <div className={s.headActions}>
            {turns.length > 0 && (
              <button
                type="button"
                className={s.clearBtn}
                onClick={clear}
              >
                Nueva consulta
              </button>
            )}
            <button
              type="button"
              className={s.close}
              onClick={onClose}
              aria-label="Ocultar Ferrobot"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </div>

        {online && onChangeAiMode && (
          <div className={s.modeSwitch} role="group" aria-label="Modo de conexión de Ferrobot">
            <button
              type="button"
              className={s.modeOption}
              data-option="online"
              data-active={aiMode === 'online'}
              aria-pressed={aiMode === 'online'}
              disabled={togglingAiMode}
              onClick={() => onChangeAiMode('online')}
              title="Groq nube con fallback automático a Ollama local"
            >
              <span className={s.modeDot} aria-hidden="true" />
              Online
            </button>
            <button
              type="button"
              className={s.modeOption}
              data-option="offline"
              data-active={aiMode === 'offline'}
              aria-pressed={aiMode === 'offline'}
              disabled={togglingAiMode}
              onClick={() => onChangeAiMode('offline')}
              title="Solo Ollama local, sin esperar internet"
            >
              <span className={s.modeDot} aria-hidden="true" />
              Offline
            </button>
          </div>
        )}
      </header>

      <ol
        ref={logRef}
        className={s.log}
        role="log"
        aria-label="Conversación con Ferrobot"
        aria-live="polite"
        aria-relevant="additions"
      >
        {turns.length === 0 && (
          <li className={s.intro}>
            <p className={s.introLead}>{ferrobotIntro.lead}</p>
            <p className={s.introNote}>{ferrobotIntro.note}</p>
            <div className={s.suggestions} role="group" aria-label="Consultas sugeridas">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.query}
                  type="button"
                  className={s.suggestion}
                  onClick={() => send(suggestion.query)}
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </li>
        )}

        {turns.map((turn) => (
          <Turn
            key={turn.id}
            turn={turn}
            disabled={thinking}
            variantIndex={variantIndex}
            onReveal={onReveal}
            onSend={send}
          />
        ))}

        {thinking && (
          <li className={s.thinkingRow} aria-hidden="true">
            <span className={s.who}>Ferrobot</span>
            <span className={s.thinking}>
              <span className={s.ticks}>
                <i />
                <i />
                <i />
              </span>
              Consultando catálogo…
            </span>
          </li>
        )}
      </ol>

      <p className="sr-only" role="status">
        {thinking ? 'Consultando el catálogo' : ''}
      </p>

      <form className={s.composer} onSubmit={onSubmit}>
        <label className={s.label} htmlFor="ferrobot-input">
          Preguntar a Ferrobot
        </label>
        <div className={s.inputRow}>
          <input
            ref={inputRef}
            id="ferrobot-input"
            type="text"
            className={s.input}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={'Ej.: gotera en canilla, mecha 8mm, clavo 2"'}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className={s.submit}
            disabled={!draft.trim() || thinking}
          >
            Consultar
          </button>
        </div>
        <p className={s.hint}>
          <kbd>Enter</kbd> envía · <kbd>Esc</kbd> o <kbd>F5</kbd> cierran
        </p>
      </form>
    </aside>
  );
}

/* --- Registro ---------------------------------------------------------- */

type VariantMap = Map<string, { product: Product; variant: Variant }>;

type TurnProps = {
  turn: FerrobotTurn;
  disabled: boolean;
  variantIndex: VariantMap;
  onReveal: (productId: string, variantId: string) => void;
  onSend: (text: string) => void;
};

function Turn({ turn, disabled, variantIndex, onReveal, onSend }: TurnProps) {
  if (turn.role === 'user') {
    return (
      <li className={s.turn} data-role="user">
        <span className={s.who}>Vos</span>
        <p className={s.userText}>{turn.text}</p>
      </li>
    );
  }

  return (
    <li className={s.turn} data-role="ferrobot">
      <span className={s.who}>Ferrobot</span>
      <Reply
        reply={turn.reply}
        disabled={disabled}
        variantIndex={variantIndex}
        onReveal={onReveal}
        onSend={onSend}
      />
    </li>
  );
}

type ReplyProps = {
  reply: FerrobotReply;
  disabled: boolean;
  variantIndex: VariantMap;
  onReveal: (productId: string, variantId: string) => void;
  onSend: (text: string) => void;
};

function Reply({ reply, disabled, variantIndex, onReveal, onSend }: ReplyProps) {
  return (
    <div className={s.reply}>
      <p className={s.lead}>{reply.lead}</p>

      {reply.cards && reply.cards.length > 0 && (
        <ul className={s.cards} aria-label="Variantes encontradas">
          {reply.cards.map((card) => (
            <li key={`${card.productId}:${card.variantId}`}>
              <VariantCard
                card={card}
                variantIndex={variantIndex}
                onReveal={onReveal}
              />
            </li>
          ))}
        </ul>
      )}

      {reply.choices && reply.choices.length > 0 && (
        <div className={s.choiceBlock}>
          {reply.choicePrompt && <p className={s.choicePrompt}>{reply.choicePrompt}</p>}
          <div className={s.choiceRow}>
            {reply.choices.map((choice, index) => (
              <Choice
                key={`${choice.query}:${index}`}
                choice={choice}
                disabled={disabled}
                onSend={onSend}
              />
            ))}
          </div>
        </div>
      )}

      {reply.note && <p className={s.note}>{reply.note}</p>}
    </div>
  );
}

function Choice({
  choice,
  disabled,
  onSend,
}: {
  choice: FerrobotChoice;
  disabled: boolean;
  onSend: (text: string) => void;
}) {
  return (
    <button
      type="button"
      className={s.choice}
      disabled={disabled}
      onClick={() => onSend(choice.query)}
    >
      {choice.label}
    </button>
  );
}

function VariantCard({
  card,
  variantIndex,
  onReveal,
}: {
  card: FerrobotCard;
  variantIndex: VariantMap;
  onReveal: (productId: string, variantId: string) => void;
}) {
  const entry = variantIndex.get(card.variantId);
  if (!entry) return null;

  const { product, variant } = entry;
  const state = stockState(variant);
  const stock =
    state === 'out'
      ? 'sin stock'
      : `${count(variant.stock)} · ${state === 'low' ? 'bajo mínimo' : 'en stock'}`;

  return (
    <button
      type="button"
      className={s.card}
      onClick={() => onReveal(product.id, variant.id)}
    >
      <span className={s.cardTop}>
        <span className={s.cardName}>{product.name}</span>
        <span className={s.cardMeasure}>{variant.label}</span>
      </span>
      <span className={s.cardBottom}>
        <span className={s.cardPrice}>{money(variant.price)}</span>
        <span className={s.cardStock} data-state={state}>
          {stock}
        </span>
        <span className={s.cardGo}>Ver en catálogo →</span>
      </span>
    </button>
  );
}
