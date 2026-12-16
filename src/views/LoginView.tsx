import { useEffect, useRef, useState, type FormEvent } from 'react';
import s from './LoginView.module.css';
import { BrandMark } from '../components/BrandMark';
import { FerroBug } from '../components/FerroBug';
import { shop } from '../data/shop';
import { signalBug } from '../lib/bug';
import { useStore } from '../store/useStore';
import type { SessionUser } from '../store/types';

type LoginViewProps = {
  onLogin: (user: SessionUser) => void;
};

const roleCopy: Record<SessionUser['role'], string> = {
  administrador: 'Tablero, inventario, empleados y reportes',
  vendedor: 'Punto de venta, mi turno y ayuda',
};

const modules = [
  { code: 'CU-01', name: 'Punto de venta', state: 'listo' },
  { code: 'CU-02', name: 'Asistente Ferrobot', state: 'listo' },
  { code: 'CU-03', name: 'Reportes y alertas', state: 'listo' },
  { code: 'CU-04', name: 'Catálogo e inventario', state: 'listo' },
  { code: '—', name: 'Backups y ayuda', state: 'listo' },
];

export function LoginView({ onLogin }: LoginViewProps) {
  const { state } = useStore();
  const activeStaff = state.staff.filter((member) => member.active);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const timer = useRef<number | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  function enter(user: SessionUser) {
    setError('');
    setPending(true);
    signalBug('happy', undefined, 1200);
    timer.current = window.setTimeout(() => onLogin(user), 260);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const user = state.staff.find(
      (candidate) => candidate.username === username.trim().toLowerCase(),
    );

    if (!user) {
      setError('No existe ese usuario en la demo.');
      signalBug('alert', undefined, 1800);
      return;
    }
    if (!user.active) {
      setError('Ese usuario está dado de baja. Pedí a administración que lo reactive.');
      signalBug('alert', undefined, 1800);
      return;
    }
    if (user.password !== password) {
      setError('La contraseña de demostración es “demo”.');
      signalBug('alert', undefined, 1800);
      passwordRef.current?.focus();
      passwordRef.current?.select();
      return;
    }

    enter(user);
  }

  return (
    <div className={s.login}>
      <section className={s.spec} aria-labelledby="login-title">
        <div className={s.brand}>
          <BrandMark size="lg" />
          <div>
            <p className={s.kicker}>Taller de Integración · UADER</p>
            <h1 className={s.title} id="login-title">
              {shop.name}
            </h1>
            <p className={s.subtitle}>{shop.subtitle}</p>
          </div>
        </div>

        <p className={s.lead}>
          Prototipo local para el mostrador: buscar, cobrar y reponer sin planillas
          paralelas. Todo lo que se ve son datos ficticios.
        </p>

        <div className={s.specBlock}>
          <p className={s.specLabel}>Módulos de esta entrega</p>
          <ul className={s.moduleList}>
            {modules.map((module) => (
              <li key={module.name} className={s.module}>
                <span className={s.moduleCode}>{module.code}</span>
                <span className={s.moduleName}>{module.name}</span>
                <span className={s.moduleState}>{module.state}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.mascot}>
          <FerroBug label="Ferrobot, el ayudante de mostrador" />
          <p className={s.mascotText}>
            <strong>Ferrobot</strong> te espera adentro: busca, cobra y repone
            con vos. Es un bicho de taller, no un adorno.
          </p>
        </div>

        <p className={s.footNote}>
          <span className={s.dot} aria-hidden="true" />
          Demo sin internet · sin backend ni base de datos real
        </p>
      </section>

      <section className={s.access} aria-label="Acceso al sistema">
        <div className={s.card}>
          <header className={s.cardHead}>
            <p className={s.kicker}>Acceso de demostración</p>
            <h2 className={s.cardTitle}>Entrar al sistema</h2>
            <p className={s.cardText}>
              Elegí un perfil para recorrer la demo o usá las credenciales simuladas.
            </p>
          </header>

          <div className={s.quick}>
            {activeStaff.map((user) => (
              <button
                key={user.id}
                type="button"
                className={s.quickButton}
                onClick={() => enter(user)}
                disabled={pending}
              >
                <span className={s.quickInitials} aria-hidden="true">
                  {user.initials}
                </span>
                <span className={s.quickText}>
                  <span className={s.quickName}>{user.name}</span>
                  <span className={s.quickRole}>{roleCopy[user.role]}</span>
                </span>
                <span className={s.quickGo} aria-hidden="true">
                  →
                </span>
              </button>
            ))}
          </div>

          <div className={s.divider}>
            <span>o ingresá con usuario</span>
          </div>

          <form className={s.form} onSubmit={onSubmit}>
            <label className={s.field}>
              <span className={s.label}>Usuario</span>
              <input
                className={s.input}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError('');
                }}
                autoComplete="username"
                spellCheck={false}
                disabled={pending}
              />
            </label>

            <label className={s.field}>
              <span className={s.label}>Contraseña</span>
              <input
                ref={passwordRef}
                className={s.input}
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError('');
                }}
                autoComplete="current-password"
                disabled={pending}
              />
            </label>

            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}

            <button type="submit" className={s.submit} disabled={pending}>
              {pending ? 'Verificando…' : 'Entrar'}
              <kbd>Enter</kbd>
            </button>
          </form>

          <p className={s.credentials}>
            Credenciales de la demo: <code>admin / demo</code> y{' '}
            <code>vendedor / demo</code>. La autenticación es simulada (D-03).
          </p>
        </div>

        <p className={s.legal}>
          {shop.demoNote} · Los nombres, precios y movimientos son ficticios.
        </p>
      </section>
    </div>
  );
}
