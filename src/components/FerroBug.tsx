import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import s from './FerroBug.module.css';
import { onBugSignal, type BugMood } from '../lib/bug';

type FerroBugProps = {
  /** Tamaño en píxeles. Si se omite, manda `--bug-size` del contenedor. */
  size?: number;
  /** Si se pasa, el bicho es un botón que abre Ferrobot. */
  onOpen?: () => void;
  label?: string;
  hint?: string;
  /** Atajo que anuncia el botón, por ejemplo F5. */
  shortcut?: string;
  /** Estado controlado; útil para el avatar del panel. */
  mood?: BugMood;
  /** Escucha las señales globales. */
  live?: boolean;
  /** El panel de Ferrobot está abierto: antenas atentas. */
  listening?: boolean;
  className?: string;
};

function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * El bicho de taller: una tuerca con patas de varilla, nivel de burbuja en el
 * pecho y una cinta métrica por antena.
 *
 * Vive en el riel y reacciona a lo que pasa en la app. No toca nada: los
 * gestos son informativos y la única acción posible es abrir Ferrobot.
 * El SVG está separado en capas para que la respiración, el parpadeo y el
 * gesto del momento puedan animarse sin pelear por el mismo `transform`.
 */
export function FerroBug({
  size,
  onOpen,
  label,
  hint,
  shortcut,
  mood: controlledMood,
  live = true,
  listening = false,
  className,
}: FerroBugProps) {
  const [signalMood, setSignalMood] = useState<BugMood>('idle');
  const [note, setNote] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);
  const [act, setAct] = useState<'none' | 'look-left' | 'look-right' | 'tap'>(
    'none',
  );

  const rootRef = useRef<HTMLElement | null>(null);
  const signalTimer = useRef<number | null>(null);
  const blinkTimer = useRef<number | null>(null);
  const blinkCloseTimer = useRef<number | null>(null);
  const actTimer = useRef<number | null>(null);
  const actCloseTimer = useRef<number | null>(null);

  const activeMood = controlledMood ?? signalMood;
  const shownAct = activeMood === 'idle' ? act : 'none';
  const bubble = note ?? hint;

  /* Señales de la app: cada gesto dura lo que pide la vista. */
  useEffect(() => {
    if (!live) return;

    const off = onBugSignal((signal) => {
      setSignalMood(signal.mood);
      setNote(signal.note ?? null);

      if (signalTimer.current !== null) window.clearTimeout(signalTimer.current);
      signalTimer.current = window.setTimeout(() => {
        setSignalMood('idle');
        setNote(null);
      }, signal.ttl);
    });

    return () => {
      off();
      if (signalTimer.current !== null) window.clearTimeout(signalTimer.current);
    };
  }, [live]);

  /* Parpadeo con intervalos irregulares: si fuera exacto parecería un metrónomo. */
  useEffect(() => {
    if (reducedMotion()) return;

    const schedule = () => {
      blinkTimer.current = window.setTimeout(
        () => {
          setBlink(true);
          blinkCloseTimer.current = window.setTimeout(() => {
            setBlink(false);
            schedule();
          }, 130);
        },
        2400 + Math.random() * 3600,
      );
    };

    schedule();
    return () => {
      if (blinkTimer.current !== null) window.clearTimeout(blinkTimer.current);
      if (blinkCloseTimer.current !== null) {
        window.clearTimeout(blinkCloseTimer.current);
      }
    };
  }, []);

  /* Monerías de reposo: mirar a un lado o golpear el piso con una pata. */
  useEffect(() => {
    if (reducedMotion()) return;

    const schedule = () => {
      actTimer.current = window.setTimeout(
        () => {
          const options = ['look-left', 'look-right', 'tap'] as const;
          setAct(options[Math.floor(Math.random() * options.length)]);
          actCloseTimer.current = window.setTimeout(() => {
            setAct('none');
            schedule();
          }, 1100);
        },
        7000 + Math.random() * 7000,
      );
    };

    schedule();
    return () => {
      if (actTimer.current !== null) window.clearTimeout(actTimer.current);
      if (actCloseTimer.current !== null) window.clearTimeout(actCloseTimer.current);
    };
  }, []);

  /* Los ojos siguen el puntero con 2 px de recorrido. Muy poco: compañía, no
     vigilancia. En pantallas táctiles no hay pointermove y queda quieto. */
  useEffect(() => {
    if (reducedMotion()) return;
    const node = rootRef.current;
    if (!node) return;

    let frame = 0;
    let lastX = 0;
    let lastY = 0;

    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = lastX - cx;
      const dy = lastY - cy;
      const distance = Math.hypot(dx, dy) || 1;
      const strength = Math.min(1, distance / 260);
      const reach = 2.2 * strength;

      node.style.setProperty('--eye-x', `${(dx / distance) * reach}px`);
      node.style.setProperty('--eye-y', `${(dy / distance) * reach}px`);
    };

    const onMove = (event: PointerEvent) => {
      lastX = event.clientX;
      lastY = event.clientY;
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const reset = () => {
      node.style.setProperty('--eye-x', '0px');
      node.style.setProperty('--eye-y', '0px');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', reset);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const style = size
    ? ({ '--bug-size': `${size}px` } as CSSProperties)
    : undefined;

  const content: ReactNode = (
    <>
      <span className={s.figure}>
        <svg
          className={s.art}
          viewBox="0 0 120 120"
          aria-hidden="true"
          focusable="false"
        >
          <ellipse className={s.shadow} cx="60" cy="115" rx="27" ry="3.4" />

          <g className={s.legs}>
            <g className={s.legLeft}>
              <path className={s.rod} d="M48 99 C43 102 41 106 39 110" />
              <path className={s.thread} d="M45 101 l-2 1 M43 104 l-2 1 M41 107 l-2 1" />
              <circle className={s.joint} cx="42" cy="105" r="3.2" />
              <circle className={s.jointHole} cx="42" cy="105" r="0.9" />
              <path
                className={s.foot}
                d="M35 110 L38 108 L42 110 L42 114 L38 116 L35 114 Z"
              />
            </g>
            <g className={s.legRight}>
              <path className={s.rod} d="M72 99 C77 102 79 106 81 110" />
              <path className={s.thread} d="M75 101 l2 1 M77 104 l2 1 M79 107 l2 1" />
              <circle className={s.joint} cx="78" cy="105" r="3.2" />
              <circle className={s.jointHole} cx="78" cy="105" r="0.9" />
              <path
                className={s.foot}
                d="M78 110 L81 108 L85 110 L85 114 L81 116 L78 114 Z"
              />
            </g>
          </g>

          <g className={s.body}>
            <path
              className={s.nutBody}
              d="M60 50 L84 64 L84 90 L60 104 L36 90 L36 64 Z"
            />
            <path className={s.facet} d="M38 66 L58 55 L58 100 L38 89 Z" />
            <path className={s.seam} d="M60 52 V102" />

            <g className={s.rivets}>
              <circle cx="44" cy="63" r="1.8" />
              <circle cx="76" cy="63" r="1.8" />
              <circle cx="44" cy="91" r="1.8" />
              <circle cx="76" cy="91" r="1.8" />
            </g>

            <g className={s.level}>
              <circle className={s.levelWell} cx="60" cy="78" r="12.4" />
              <circle className={s.levelVial} cx="60" cy="78" r="8.6" />
              <path className={s.levelCross} d="M51.4 78 H68.6 M60 69.4 V86.6" />
              <g className={s.levelBubble}>
                <circle className={s.bubbleBody} cx="60" cy="78" r="2.9" />
                <circle className={s.levelGlint} cx="61" cy="77" r="0.9" />
              </g>
            </g>
          </g>

          <g className={s.armLeft}>
            <path className={s.rod} d="M37 70 C29 74 25 82 26 90" />
            <path className={s.thread} d="M32 75 l-2 1 M29 81 l-2 1 M27 86 l-2 1" />
            <circle className={s.joint} cx="37" cy="70" r="3" />
            <circle className={s.jointHole} cx="37" cy="70" r="0.8" />
            <circle className={s.joint} cx="26" cy="90" r="3.2" />
            <circle className={s.jointHole} cx="26" cy="90" r="0.9" />
          </g>

          <g className={s.armRight}>
            <path className={s.rod} d="M83 70 C91 73 95 71 95 65" />
            <path className={s.thread} d="M87 71 l1 2 M91 72 l1 2" />
            <circle className={s.joint} cx="83" cy="70" r="3" />
            <circle className={s.jointHole} cx="83" cy="70" r="0.8" />
            <circle className={s.joint} cx="95" cy="65" r="3.2" />
            <circle className={s.jointHole} cx="95" cy="65" r="0.9" />

            <g className={s.wrench}>
              <path
                className={s.wrenchBody}
                d="M92.4 64 L97.6 64 L97.6 52 L99.8 52 L99.8 46.8 L96.4 46.8 L95 49.4 L93.6 46.8 L90.2 46.8 L90.2 52 L92.4 52 Z"
              />
              <circle className={s.wrenchHole} cx="95" cy="53.2" r="1.3" />
              <path className={s.wrenchGrip} d="M93 56 L97 56" />
            </g>
          </g>

          <g className={s.head}>
            <g className={s.headMood}>
              <path
                className={s.headNut}
                d="M60 16 L79 27 L79 49 L60 60 L41 49 L41 27 Z"
              />
              <circle className={s.face} cx="60" cy="38" r="16" />

              <g className={s.faceTicks}>
                <path d="M60 22.5 V25" />
                <path d="M60 51 V53.5" />
                <path d="M44.5 38 H47" />
                <path d="M73 38 H75.5" />
              </g>

              <g className={s.eyesOpen}>
                <circle className={s.eyeWhite} cx="52.8" cy="37" r="6.4" />
                <circle className={s.eyeWhite} cx="67.2" cy="37" r="6.4" />
                <g className={s.pupils}>
                  <circle className={s.pupil} cx="53.6" cy="37.8" r="2.5" />
                  <circle className={s.pupil} cx="66.4" cy="37.8" r="2.5" />
                  <circle className={s.glint} cx="54.4" cy="36.7" r="0.9" />
                  <circle className={s.glint} cx="67.2" cy="36.7" r="0.9" />
                </g>
              </g>

              <g className={s.eyesClosed}>
                <path d="M47 37 Q52.8 41 58.6 37" />
                <path d="M61.4 37 Q67.2 41 73 37" />
              </g>

              <g className={s.eyesHappy}>
                <path d="M47 39 Q52.8 32.5 58.6 39" />
                <path d="M61.4 39 Q67.2 32.5 73 39" />
              </g>

              <g className={s.brows}>
                <path d="M46.5 28.5 L53 30.5" />
                <path d="M73.5 28.5 L67 30.5" />
              </g>

              <ellipse className={s.cheek} cx="46.5" cy="45.5" rx="3" ry="1.9" />
              <ellipse className={s.cheek} cx="73.5" cy="45.5" rx="3" ry="1.9" />

              <path className={s.mouthSmile} d="M54.5 46.5 Q60 51.5 65.5 46.5" />
              <path className={s.mouthHappy} d="M53.5 45.5 Q60 53 66.5 45.5" />
              <ellipse className={s.mouthO} cx="60" cy="48.5" rx="2.6" ry="3.2" />
              <ellipse className={s.mouthTalk} cx="60" cy="48.5" rx="2.6" ry="1.8" />

              <g className={s.tape}>
                <g className={s.tapeMood}>
                  <path
                    className={s.tapeRibbon}
                    d="M58 17 C54 10 46 5 37 6 L37 10 C45 9 52 13 55 19 Z"
                  />
                  <path
                    className={s.tapeTicks}
                    d="M51 8.5 L51.6 11.8 M45 6.5 L45.4 9.8 M40 6 L40 9.4"
                  />
                  <path className={s.tapeHook} d="M37 6 L33 5 L33 9" />
                </g>
                <circle className={s.reel} cx="60" cy="16" r="3.6" />
                <path className={s.reelSlot} d="M57.5 16 H62.5" />
              </g>
            </g>
          </g>

          <g className={s.sparks}>
            <path d="M28 24 l-4 -4" />
            <path d="M25 31 l-5 -1" />
            <path d="M92 24 l4 -4" />
            <path d="M95 31 l5 -1" />
          </g>

          <g className={s.alertMark}>
            <path d="M100 16 L97 26" />
            <circle cx="96.4" cy="30" r="1.7" />
          </g>
        </svg>
      </span>

      {bubble && (
        <span className={s.bubble} data-note={note ? 'true' : 'false'} aria-hidden="true">
          {bubble}
        </span>
      )}
    </>
  );

  const shared = {
    'data-mood': activeMood,
    'data-blink': blink ? 'true' : 'false',
    'data-act': shownAct,
    'data-listening': listening ? 'true' : 'false',
    'data-static': onOpen ? 'false' : 'true',
    style,
    className: [s.bug, className].filter(Boolean).join(' '),
  } as const;

  if (onOpen) {
    return (
      <button
        type="button"
        ref={(node) => {
          rootRef.current = node;
        }}
        {...shared}
        onClick={onOpen}
        aria-label={label ?? 'Abrir Ferrobot'}
        aria-keyshortcuts={shortcut}
        title={hint ?? label}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      ref={(node) => {
        rootRef.current = node;
      }}
      {...shared}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      {content}
    </span>
  );
}
