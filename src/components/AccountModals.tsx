import { useEffect, useState, type FormEvent } from 'react';
import {
  changePasswordApi,
  fetchMyNotificationsApi,
  markNotificationReadApi,
  type MyNotificationDto,
} from '../lib/api';
import { dateTime } from '../lib/format';
import a from '../styles/admin.module.css';

type NotificationsModalProps = {
  onClose: () => void;
  onUnreadChange: (count: number) => void;
};

export function NotificationsModal({
  onClose,
  onUnreadChange,
}: NotificationsModalProps) {
  const [items, setItems] = useState<MyNotificationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMyNotificationsApi(false)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        onUnreadChange(res.noLeidas);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los avisos.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onUnreadChange]);

  async function handleRead(id: number) {
    setMarkingId(id);
    try {
      await markNotificationReadApi(id);
      const updated = await fetchMyNotificationsApi(false);
      setItems(updated.items);
      onUnreadChange(updated.noLeidas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo marcar como leído.');
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div className={a.modalBackdrop} role="presentation" onClick={onClose}>
      <div
        className={a.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={a.modalHead}>
          <h2 className={a.modalTitle} id="notif-modal-title">
            Comunicados internos
          </h2>
          <button type="button" className={`${a.btnGhost} ${a.btnSmall}`} onClick={onClose}>
            Cerrar
          </button>
        </header>

        <div className={a.modalBody}>
          {error && <p className={a.bannerError}>{error}</p>}
          {loading ? (
            <p className={a.empty}>Cargando comunicados…</p>
          ) : items.length === 0 ? (
            <p className={a.empty}>No tenés comunicados vigentes en este momento.</p>
          ) : (
            items.map((item) => {
              const tone =
                item.prioridad === 'URGENTE'
                  ? 'danger'
                  : item.prioridad === 'AVISO'
                    ? 'warn'
                    : 'neutral';
              return (
                <article key={item.id} className={a.section}>
                  <header className={a.sectionHead}>
                    <span className={a.sectionTitle}>{item.titulo}</span>
                    <span className={a.badge} data-tone={tone}>
                      {item.prioridad} · {item.alcance}
                    </span>
                  </header>
                  <div className={a.sectionBody}>
                    <p>{item.mensaje}</p>
                    <div className={a.toolbarInline}>
                      <span className={a.sectionMeta}>
                        De {item.remitente.name} · {dateTime(new Date(item.creadoEn))}
                      </span>
                      {item.leida ? (
                        <span className={a.badge} data-tone="ok">
                          Leído
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={`${a.btnPrimary} ${a.btnSmall}`}
                          disabled={markingId === item.id}
                          onClick={() => handleRead(item.id)}
                        >
                          {markingId === item.id ? 'Confirmando…' : 'Marcar leído'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

type ChangePasswordModalProps = {
  onClose: () => void;
  onPasswordChanged: () => void;
};

export function ChangePasswordModal({
  onClose,
  onPasswordChanged,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword || !newPassword) {
      setError('Completá ambos campos.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await changePasswordApi(currentPassword, newPassword);
      onPasswordChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={a.modalBackdrop} role="presentation" onClick={onClose}>
      <div
        className={a.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwd-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className={a.modalHead}>
          <h2 className={a.modalTitle} id="pwd-modal-title">
            Cambiar contraseña propia
          </h2>
          <button type="button" className={`${a.btnGhost} ${a.btnSmall}`} onClick={onClose}>
            Cerrar
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className={a.modalBody}>
            <div className={a.field}>
              <label className={a.label} htmlFor="cp-current">
                Contraseña actual
              </label>
              <input
                id="cp-current"
                type="password"
                className={a.input}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
              />
            </div>

            <div className={a.field}>
              <label className={a.label} htmlFor="cp-new">
                Nueva contraseña (mín. 8 caracteres, letras y números)
              </label>
              <input
                id="cp-new"
                type="password"
                className={a.input}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            <div className={a.field}>
              <label className={a.label} htmlFor="cp-confirm">
                Repetir nueva contraseña
              </label>
              <input
                id="cp-confirm"
                type="password"
                className={a.input}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>

            {error && <p className={a.bannerError}>{error}</p>}
            <p className={a.sectionMeta}>
              Al actualizar tu contraseña, se cerrará la sesión actual para volver a ingresar con la nueva clave.
            </p>
          </div>

          <footer className={a.modalFoot}>
            <button type="button" className={a.btnGhost} onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className={a.btnPrimary} disabled={submitting}>
              {submitting ? 'Guardando…' : 'Actualizar contraseña'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
