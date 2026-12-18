import { useEffect, useState, type ReactNode } from 'react';
import type { SectionId, UserRole } from '../lib/api';
import { numericDate, time } from '../lib/format';
import s from './AppShell.module.css';

type RailSection = {
  id: SectionId;
  short: string;
  label: string;
  hint: string;
  adminOnly?: boolean;
};

const adminHomeSection: RailSection = {
  id: 'dashboard',
  short: 'ADM',
  label: 'Dashboard de administración',
  hint: 'F9',
  adminOnly: true,
};

const primarySections: RailSection[] = [
  { id: 'pos', short: 'POS', label: 'Punto de venta', hint: 'F1' },
  { id: 'caja', short: 'CAJA', label: 'Ventas y cierre de caja', hint: 'Caja' },
  { id: 'catalogo', short: 'CAT', label: 'Catálogo y variantes', hint: 'Admin', adminOnly: true },
  { id: 'inventario', short: 'INV', label: 'Stock, alertas y proveedores', hint: 'Admin', adminOnly: true },
  { id: 'reportes', short: 'REP', label: 'Reportes oficiales', hint: 'Admin', adminOnly: true },
  { id: 'sistema', short: 'SIS', label: 'Backups, usuarios, correos y logs', hint: 'Admin', adminOnly: true },
];

type AppShellProps = {
  role: UserRole;
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
  sectionTitle: string;
  guide: ReactNode;
  assistantOpen: boolean;
  onAssistantToggle: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenChangePassword: () => void;
  userLabel: string;
  onLogout: () => void;
  children: ReactNode;
};

export function AppShell({
  role,
  activeSection,
  onNavigate,
  sectionTitle,
  guide,
  assistantOpen,
  onAssistantToggle,
  unreadNotifications,
  onOpenNotifications,
  onOpenChangePassword,
  userLabel,
  onLogout,
  children,
}: AppShellProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const visibleSections = primarySections.filter(
    (item) => !item.adminOnly || role === 'ADMIN',
  );

  return (
    <div className={s.shell} data-role={role}>
      <aside className={s.rail} aria-label="Secciones del sistema">
        <div className={s.mark} aria-hidden="true">
          <span className={s.markH} />
          <span className={s.markV} />
        </div>

        <nav className={s.nav}>
          {role === 'ADMIN' && (
            <>
              <button
                type="button"
                className={s.railItem}
                data-active={activeSection === adminHomeSection.id}
                aria-current={activeSection === adminHomeSection.id ? 'page' : undefined}
                onClick={() => onNavigate(adminHomeSection.id)}
                title={`${adminHomeSection.label} · ${adminHomeSection.hint}`}
              >
                <span className={s.railTick} aria-hidden="true" />
                <span className={s.railShort} aria-hidden="true">
                  {adminHomeSection.short}
                </span>
                <span className="sr-only">
                  {adminHomeSection.label} ({adminHomeSection.hint})
                </span>
              </button>
              <span className={s.railSplit} aria-hidden="true" />
            </>
          )}

          {visibleSections.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={s.railItem}
                data-active={isActive}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                title={`${item.label} · ${item.hint}`}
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
            data-open={assistantOpen}
            aria-expanded={assistantOpen}
            aria-controls="ferrobot"
            aria-keyshortcuts="F5"
            onClick={onAssistantToggle}
            title="Ferrobot IA · F5"
          >
            <span className={s.railTick} aria-hidden="true" />
            <span className={s.railShort} aria-hidden="true">
              IA
            </span>
            <span className="sr-only">Ferrobot IA (F5)</span>
          </button>

          <button
            type="button"
            className={s.railItem}
            data-active={activeSection === 'ayuda'}
            aria-current={activeSection === 'ayuda' ? 'page' : undefined}
            onClick={() => onNavigate('ayuda')}
            title="Manual de usuario y ayuda"
          >
            <span className={s.railTick} aria-hidden="true" />
            <span className={s.railShort} aria-hidden="true">
              AYU
            </span>
            <span className="sr-only">Manual de usuario y ayuda</span>
          </button>
        </nav>

        <p className={s.railFoot} aria-hidden="true">
          {role === 'ADMIN' ? 'ADM' : 'POS'}
        </p>
      </aside>

      <div className={s.main}>
        <header className={s.guide}>
          <div className={s.guideLead}>
            <span className={s.roleBadge} data-role={role}>
              {role === 'ADMIN' ? 'MODO ADMIN' : 'MOSTRADOR · EMPLEADO'}
            </span>
            <span className={s.guideSection}>{sectionTitle}</span>
            <div className={s.guideWords}>{guide}</div>
          </div>

          <div className={s.guideMeta}>
            {role === 'ADMIN' && activeSection !== 'dashboard' && (
              <button
                type="button"
                className={s.quickJumpBtn}
                onClick={() => onNavigate('dashboard')}
              >
                ← Dashboard
              </button>
            )}
            <span className={s.clock}>
              {numericDate(now)} · {time(now)}
            </span>
            <span className={s.rule} aria-hidden="true" />
            <button
              type="button"
              className={s.metaBtn}
              data-alert={unreadNotifications > 0}
              onClick={onOpenNotifications}
            >
              Avisos{unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
            </button>
            <button
              type="button"
              className={s.metaBtn}
              onClick={onOpenChangePassword}
            >
              Clave
            </button>
            <span className={s.user}>{userLabel}</span>
            <button type="button" className={s.logoutBtn} onClick={onLogout}>
              Salir
            </button>
          </div>
        </header>

        <main className={s.content}>{children}</main>
      </div>
    </div>
  );
}
