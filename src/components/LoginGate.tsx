import { useState, type FormEvent } from 'react';
import {
  loginApi,
  resetPasswordWithTokenApi,
  type SessionUser,
} from '../lib/api';
import s from './LoginGate.module.css';

type LoginGateProps = {
  onSuccess: (user: SessionUser) => void;
};

export function LoginGate({ onSuccess }: LoginGateProps) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Ingresá usuario y contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await loginApi(identifier.trim(), password);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  async function onResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetToken.trim() || !newPassword) {
      setError('Completá el código de recuperación y tu nueva contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await resetPasswordWithTokenApi(resetToken.trim(), newPassword);
      setResetToken('');
      setNewPassword('');
      setMode('login');
      setNotice('Contraseña actualizada correctamente. Ya podés iniciar sesión.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo aplicar el código de recuperación.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={s.backdrop}>
      <section className={s.card} aria-labelledby="login-title">
        <header className={s.head}>
          <p className={s.kicker}>Ferretería POS · Acceso al sistema</p>
          <h1 className={s.title} id="login-title">
            {mode === 'login' ? 'Iniciar sesión' : 'Recuperar contraseña'}
          </h1>
        </header>

        {mode === 'login' ? (
          <form className={s.form} onSubmit={onLoginSubmit}>
            <div className={s.field}>
              <label className={s.label} htmlFor="login-identifier">
                Usuario o email
              </label>
              <input
                id="login-identifier"
                type="text"
                className={s.input}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className={s.field}>
              <label className={s.label} htmlFor="login-password">
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                className={s.input}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </div>

            {notice && (
              <p className={s.hint} role="status">
                {notice}
              </p>
            )}

            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}

            <div className={s.actions}>
              <button type="submit" className={s.primary} disabled={submitting}>
                {submitting ? 'Ingresando…' : 'Ingresar'}
              </button>
              <button
                type="button"
                className={s.ghost}
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('reset');
                }}
              >
                Tengo un código de recuperación
              </button>
            </div>
            <p className={s.hint}>
              El sistema abre automáticamente el Panel de Administración o el Mostrador según tu rol.
            </p>
          </form>
        ) : (
          <form className={s.form} onSubmit={onResetSubmit}>
            <div className={s.field}>
              <label className={s.label} htmlFor="reset-token">
                Código temporal (entregado por el administrador)
              </label>
              <input
                id="reset-token"
                type="text"
                className={s.input}
                value={resetToken}
                onChange={(event) => setResetToken(event.target.value)}
                autoComplete="off"
                autoFocus
              />
            </div>

            <div className={s.field}>
              <label className={s.label} htmlFor="reset-new-password">
                Nueva contraseña (mín. 8 caracteres, letras y números)
              </label>
              <input
                id="reset-new-password"
                type="password"
                className={s.input}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
              />
            </div>

            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}

            <div className={s.actions}>
              <button type="submit" className={s.primary} disabled={submitting}>
                {submitting ? 'Guardando…' : 'Definir nueva contraseña'}
              </button>
              <button
                type="button"
                className={s.ghost}
                onClick={() => {
                  setError(null);
                  setMode('login');
                }}
              >
                Volver al inicio de sesión
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
