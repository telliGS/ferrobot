import { useCallback, useEffect, useState } from 'react';
import {
  ChangePasswordModal,
  NotificationsModal,
} from './components/AccountModals';
import { AppShell } from './components/AppShell';
import { BootDial } from './components/BootDial';
import { LoginGate } from './components/LoginGate';
import {
  assistantStatusApi,
  fetchMyNotificationsApi,
  logoutApi,
  meApi,
  setAssistantModeApi,
  type AssistantMode,
  type SectionId,
  type SessionUser,
  type UserRole,
} from './lib/api';
import {
  AdminDashboardView,
  type DashboardFlagId,
  type NavTarget,
} from './views/AdminDashboardView';
import { AyudaView } from './views/AyudaView';
import { CajaView } from './views/CajaView';
import { CatalogoView } from './views/CatalogoView';
import { InventarioView } from './views/InventarioView';
import { PosView } from './views/PosView';
import { ReportesView } from './views/ReportesView';
import { SistemaView } from './views/SistemaView';

const SECTION_META: Record<SectionId, { title: string; defaultGuide: string }> = {
  dashboard: {
    title: 'Dashboard Admin',
    defaultGuide: 'Elegí una sección por flag o tarjeta',
  },
  pos: {
    title: 'Punto de venta',
    defaultGuide: 'Búsqueda rápida, variantes y emisión de remito interno',
  },
  caja: {
    title: 'Caja y ventas',
    defaultGuide: 'Arqueo por medio de pago e historial de comprobantes internos',
  },
  catalogo: {
    title: 'Catálogo',
    defaultGuide: 'ABM de productos, variantes, categorías, marcas y reglas IA',
  },
  inventario: {
    title: 'Inventario',
    defaultGuide: 'Movimientos de stock, alertas de mínimo y proveedores',
  },
  reportes: {
    title: 'Reportes',
    defaultGuide: '3 reportes oficiales exportables (Excel con logo / CSV)',
  },
  sistema: {
    title: 'Sistema',
    defaultGuide: 'Backups cifrados (BD + config), usuarios, correos, comunicados y logs de ingreso',
  },
  ayuda: {
    title: 'Manual de usuario',
    defaultGuide: 'Guías paso a paso para Administrador y Empleado, atajos y operación offline',
  },
};

function defaultSectionForRole(role: UserRole): SectionId {
  return role === 'ADMIN' ? 'dashboard' : 'pos';
}

function defaultAssistantOpenForRole(role: UserRole): boolean {
  return role === 'VENDEDOR' && window.innerWidth > 900;
}

function isSectionAllowed(section: SectionId, role: SessionUser['role']): boolean {
  if (role === 'ADMIN') return true;
  return section === 'pos' || section === 'caja' || section === 'ayuda';
}

type NavState = NavTarget & { nonce: number };

function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState<SectionId>('pos');
  const [navState, setNavState] = useState<NavState>({ nonce: 0 });
  const [adminFlag, setAdminFlag] = useState<DashboardFlagId>('todos');
  const [posGuide, setPosGuide] = useState<string>(SECTION_META.pos.defaultGuide);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AssistantMode>('online');
  const [togglingAiMode, setTogglingAiMode] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    meApi().then((verified) => {
      if (cancelled) return;
      setUser(verified);
      if (verified) {
        setSection(defaultSectionForRole(verified.role));
        setAssistantOpen(defaultAssistantOpenForRole(verified.role));
      }
      setChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchMyNotificationsApi(true)
      .then((res) => {
        if (!cancelled) setUnreadNotifications(res.noLeidas);
      })
      .catch(() => {
        // Silencioso para no interferir con la operación del mostrador.
      });
    assistantStatusApi()
      .then((res) => {
        if (!cancelled && res.mode) setAiMode(res.mode);
      })
      .catch(() => {
        // Conserva el modo local actual si no responde.
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    function onGlobalKey(event: KeyboardEvent) {
      if (event.key === 'F1') {
        event.preventDefault();
        setAssistantOpen(false);
        setSection('pos');
      } else if (event.key === 'F9' && user?.role === 'ADMIN') {
        event.preventDefault();
        setAssistantOpen(false);
        setSection('dashboard');
      }
    }
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [user]);

  const handleLogout = useCallback(async () => {
    if (user) {
      await logoutApi();
    }
    setUser(null);
    setSection('pos');
    setNavState({ nonce: 0 });
    setAdminFlag('todos');
    setAssistantOpen(false);
    setUnreadNotifications(0);
    setNotificationsOpen(false);
    setChangePasswordOpen(false);
  }, [user]);

  const handleNavigate = useCallback(
    (next: SectionId, target?: NavTarget) => {
      if (!user || !isSectionAllowed(next, user.role)) return;
      if (next !== 'pos' && user.role === 'ADMIN') setAssistantOpen(false);
      if (target) {
        setNavState((prev) => ({ ...target, nonce: prev.nonce + 1 }));
      }
      setSection(next);
    },
    [user],
  );

  const handleOpenAssistant = useCallback(() => {
    setSection('pos');
    setAssistantOpen(true);
  }, []);

  const handleToggleAssistant = useCallback(() => {
    if (section !== 'pos') {
      setSection('pos');
      setAssistantOpen(true);
      return;
    }
    setAssistantOpen((open) => !open);
  }, [section]);

  const handleCloseAssistant = useCallback(() => {
    setAssistantOpen(false);
  }, []);

  const handleSetAiMode = useCallback(
    (next: AssistantMode) => {
      if (togglingAiMode || next === aiMode) return;
      const previous = aiMode;
      setAiMode(next);
      setTogglingAiMode(true);
      setAssistantModeApi(next)
        .then((res) => {
          setAiMode(res.mode ?? next);
        })
        .catch(() => {
          setAiMode(previous);
        })
        .finally(() => {
          setTogglingAiMode(false);
        });
    },
    [aiMode, togglingAiMode],
  );

  const safeSection: SectionId =
    user && isSectionAllowed(section, user.role)
      ? section
      : user
        ? defaultSectionForRole(user.role)
        : 'pos';

  return (
    <>
      <BootDial />
      {checking ? null : user ? (
        <AppShell
          role={user.role}
          activeSection={safeSection}
          onNavigate={(next) => handleNavigate(next)}
          sectionTitle={SECTION_META[safeSection].title}
          guide={safeSection === 'pos' ? posGuide : SECTION_META[safeSection].defaultGuide}
          assistantOpen={safeSection === 'pos' && assistantOpen}
          onAssistantToggle={handleToggleAssistant}
          unreadNotifications={unreadNotifications}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onOpenChangePassword={() => setChangePasswordOpen(true)}
          userLabel={`${user.name} · ${user.role}`}
          onLogout={() => void handleLogout()}
        >
          {safeSection === 'dashboard' && user.role === 'ADMIN' && (
            <AdminDashboardView
              user={user}
              aiMode={aiMode}
              togglingAiMode={togglingAiMode}
              onChangeAiMode={handleSetAiMode}
              activeFlag={adminFlag}
              onFlagChange={setAdminFlag}
              onNavigate={handleNavigate}
            />
          )}
          {safeSection === 'pos' && (
            <PosView
              assistantOpen={assistantOpen}
              aiMode={aiMode}
              togglingAiMode={togglingAiMode}
              onChangeAiMode={handleSetAiMode}
              onOpenAssistant={handleOpenAssistant}
              onCloseAssistant={handleCloseAssistant}
              onToggleAssistant={handleToggleAssistant}
              onGuideChange={setPosGuide}
            />
          )}
          {safeSection === 'caja' && <CajaView user={user} />}
          {safeSection === 'catalogo' && user.role === 'ADMIN' && (
            <CatalogoView
              key={`cat-${navState.nonce}-${navState.catalogoTab ?? 'productos'}`}
              initialTab={navState.catalogoTab}
            />
          )}
          {safeSection === 'inventario' && user.role === 'ADMIN' && (
            <InventarioView
              key={`inv-${navState.nonce}-${navState.inventarioTab ?? 'movimientos'}`}
              initialTab={navState.inventarioTab}
            />
          )}
          {safeSection === 'reportes' && user.role === 'ADMIN' && (
            <ReportesView
              key={`rep-${navState.nonce}-${navState.reportesTab ?? 'ventas'}`}
              initialTab={navState.reportesTab}
            />
          )}
          {safeSection === 'sistema' && user.role === 'ADMIN' && (
            <SistemaView
              key={`sis-${navState.nonce}-${navState.sistemaTab ?? 'backups'}-${navState.auditSoloAccesos ? '1' : '0'}`}
              currentUser={user}
              initialTab={navState.sistemaTab}
              initialAuditSoloAccesos={navState.auditSoloAccesos}
            />
          )}
          {safeSection === 'ayuda' && <AyudaView role={user.role} />}

          {notificationsOpen && (
            <NotificationsModal
              onClose={() => setNotificationsOpen(false)}
              onUnreadChange={setUnreadNotifications}
            />
          )}
          {changePasswordOpen && (
            <ChangePasswordModal
              onClose={() => setChangePasswordOpen(false)}
              onPasswordChanged={() => void handleLogout()}
            />
          )}
        </AppShell>
      ) : (
        <LoginGate
          onSuccess={(loggedUser) => {
            setUser(loggedUser);
            setSection(defaultSectionForRole(loggedUser.role));
            setAssistantOpen(defaultAssistantOpenForRole(loggedUser.role));
            setNavState({ nonce: 0 });
            setAdminFlag('todos');
          }}
        />
      )}
    </>
  );
}

export default App;
