import { useEffect, useState, type ReactNode } from 'react';
import s from './AppShell.module.css';
import { FerroBug } from './FerroBug';
import { useChrome, type Route } from '../app/chrome';
import { signalBug } from '../lib/bug';
import { numericDate, time } from '../lib/format';
import type { Role } from '../store/types';

type Section = {
  route: Route;
  short: string;
  label: string;
  hint: string;
  roles: Role[];
};

const sections: Section[] = [
  {
    route: 'pos',
    short: 'POS',
    label: 'Punto de venta',
    hint: 'F1',
    roles: ['administrador', 'vendedor'],
  },
  {
    route: 'dashboard',
    short: 'TAL',
    label: 'Tablero y alertas',
    hint: 'F7',
    roles: ['administrador'],
  },
  {
    route: 'inventory',
    short: 'INV',
    label: 'Inventario',
    hint: 'F3',
    roles: ['administrador'],
  },
  {
    route: 'reports',
    short: 'REP',
    label: 'Reportes',
    hint: 'F4',
    roles: ['administrador'],
  },
  {
    route: 'backups',
    short: 'BKP',
    label: 'Backups',
    hint: 'F8',
    roles: ['administrador'],
  },
  {
    route: 'staff',
    short: 'EMP',
    label: 'Empleados',
    hint: 'F9',
    roles: ['administrador'],
  },
  {
    route: 'help',
    short: 'AYU',
    label: 'Ayuda',
    hint: 'F6',
    roles: ['administrador', 'vendedor'],
  },
];

const assistantSection = { short: 'IA', label: 'Ferrobot', hint: 'F5' };

const roleLabel: Record<Role, string> = {
  administrador: 'Administración',
  vendedor: 'Mostrador',
};

type AppShellProps = {
  section: string;
  /** Palabras guía: qué tramo se está viendo. */
  guide: ReactNode;
  children: ReactNode;
};

export function AppShell({ section, guide, children }: AppShellProps) {
  const chrome = useChrome();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  /* Cada cambio de módulo es un gesto chico: el bicho mira para el riel. */
  useEffect(() => {
    signalBug('curious', undefined, 900);
  }, [chrome.route]);

  const visibleSections = sections.filter((item) => item.roles.includes(chrome.user.role));

  return (
    <div className={s.shell}>
      <aside className={s.rail} aria-label="Secciones del sistema">
        <div className={s.mark} aria-hidden="true">
          <span className={s.markH} />
          <span className={s.markV} />
        </div>

        <nav className={s.nav}>
          {visibleSections.map((item) => {
            const active = chrome.route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                className={s.railItem}
                data-active={active}
                aria-current={active ? 'page' : undefined}
                aria-keyshortcuts={item.hint}
                title={`${item.label} · ${item.hint}`}
                onClick={() => chrome.navigate(item.route)}
              >
                <span className={s.railTick} aria-hidden="true" />
                <span className={s.railShort} aria-hidden="true">
                  {item.short}
                </span>
                <span className="sr-only">
                  {item.label} ({item.hint})
                </span>
              </button>
            );
          })}

          <span className={s.railSplit} aria-hidden="true" />

          <button
            type="button"
            className={s.railItem}
            data-open={chrome.assistantOpen}
            aria-expanded={chrome.assistantOpen}
            aria-controls={chrome.assistantOpen ? 'ferrobot' : undefined}
            aria-keyshortcuts="F5"
            onClick={chrome.toggleAssistant}
            title="Ferrobot · F5"
          >
            <span className={s.railTick} aria-hidden="true" />
            <span className={s.railShort} aria-hidden="true">
              {assistantSection.short}
            </span>
            <span className="sr-only">
              {assistantSection.label} ({assistantSection.hint})
            </span>
          </button>
        </nav>

        <div className={s.railFoot}>
          <div className={s.bugDock}>
            <FerroBug
              onOpen={chrome.toggleAssistant}
              label="Abrir Ferrobot"
              hint="Ferrobot · F5"
              shortcut="F5"
              listening={chrome.assistantOpen}
            />
          </div>
          <span aria-hidden="true">v0.2</span>
          <button
            type="button"
            className={s.logout}
            onClick={chrome.logout}
            title="Cerrar sesión"
            aria-label={`Cerrar sesión de ${chrome.user.name}`}
          >
            SAL
          </button>
        </div>
      </aside>

      <div className={s.main}>
        <header className={s.guide}>
          <div className={s.guideLead}>
            <span className={s.guideSection}>{section}</span>
            <div className={s.guideWords}>{guide}</div>
          </div>

          <div className={s.guideMeta}>
            <span className={s.iaState} title="Asistente determinístico, sin internet">
              <span className={s.iaDot} aria-hidden="true" />
              IA local
            </span>
            <span className={s.clock}>
              {numericDate(now)} · {time(now)}
            </span>
            <span className={s.rule} aria-hidden="true" />
            <span className={s.user} title={chrome.user.name}>
              {chrome.user.name}
              <span className={s.userRole}>{roleLabel[chrome.user.role]}</span>
            </span>
          </div>
        </header>

        <main className={s.content}>{children}</main>
      </div>
    </div>
  );
}
