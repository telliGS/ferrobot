import { useEffect, useId, useRef } from 'react';
import p from '../styles/page.module.css';

type ConfirmDialogProps = {
  title: string;
  text: string;
  confirmLabel: string;
  tone?: 'normal' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
};

/** Confirmación breve. El foco arranca en Cancelar: la acción destructiva no se hereda. */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  tone = 'normal',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className={p.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className={p.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
      >
        <header className={p.dialogHead}>
          <div>
            <h2 className={p.dialogTitle} id={`${id}-title`}>
              {title}
            </h2>
            <p className={p.dialogText} id={`${id}-text`}>
              {text}
            </p>
          </div>
        </header>

        <footer className={p.dialogFoot}>
          <button type="button" className={p.ghost} onClick={onCancel} ref={cancelRef}>
            Cancelar
          </button>
          <button
            type="button"
            className={`${p.button} ${tone === 'danger' ? p.danger : ''}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
