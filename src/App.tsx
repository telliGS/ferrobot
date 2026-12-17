import { useCallback, useEffect, useState } from 'react';
import {
  ChangePasswordModal,
  NotificationsModal,
} from './components/AccountModals';
import { AppShell } from './components/AppShell';
import { BootDial } from './components/BootDial';
import { LoginGate } from './components/LoginGate';
import {
  fetchMyNotificationsApi,
  logoutApi,
  meApi,
  type SectionId,
  type SessionUser,
} from './lib/api';
import { AyudaView } from './views/AyudaView';
import { CajaView } from './views/CajaView';
import { CatalogoView } from './views/CatalogoView';
import { InventarioView } from './views/InventarioView';
import { PosView } from './views/PosView';
import { ReportesView } from './views/ReportesView';
import { SistemaView } from './views/SistemaView';

const SECTION_META: Record<SectionId, { title: string; defaultGuide: string }> = {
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
    defaultGuide: 'Dashboard KPIs y 3 reportes oficiales exportables (Excel con logo / CSV)',
  },
  sistema: {
    title: 'Sistema',
    defaultGuide: 'Backups cifrados (BD + config), usuarios, comunicados y auditoría',
  },
  ayuda: {
    title: 'Ayuda',
    defaultGuide: 'Guía funcional integrada, atajos y operación offline',
  },
};

function isSectionAllowed(section: SectionId, role: SessionUser['role']): boolean {
  if (role === 'ADMIN') return true;
  return section === 'pos' || section === 'caja' || section === 'ayuda';
}

function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState<SectionId>('pos');
  const [posGuide, setPosGuide] = useState<string>(SECTION_META.pos.defaultGuide);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    meApi().then((verified) => {
      if (cancelled) return;
      setUser(verified);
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
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    function onGlobalKey(event: KeyboardEvent) {
      if (event.key === 'F1') {
        event.preventDefault();
        setSection('pos');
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
    setAssistantOpen(false);
    setUnreadNotifications(0);
    setNotificationsOpen(false);
    setChangePasswordOpen(false);
  }, [user]);

  const handleNavigate = useCallback(
    (next: SectionId) => {
      if (!user || !isSectionAllowed(next, user.role)) return;
      if (next !== 'pos') setAssistantOpen(false);
      setSection(next);
    },
    [user],
  );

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

  const safeSection: SectionId =
    user && isSectionAllowed(section, user.role) ? section : 'pos';

  return (
    <>
      <BootDial />
      {checking ? null : user ? (
        <AppShell
          role={user.role}
          activeSection={safeSection}
          onNavigate={handleNavigate}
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
          {safeSection === 'pos' && (
            <PosView
              assistantOpen={assistantOpen}
              onCloseAssistant={handleCloseAssistant}
              onToggleAssistant={handleToggleAssistant}
              onGuideChange={setPosGuide}
            />
          )}
          {safeSection === 'caja' && <CajaView user={user} />}
          {safeSection === 'catalogo' && user.role === 'ADMIN' && <CatalogoView />}
          {safeSection === 'inventario' && user.role === 'ADMIN' && <InventarioView />}
          {safeSection === 'reportes' && user.role === 'ADMIN' && <ReportesView />}
          {safeSection === 'sistema' && user.role === 'ADMIN' && (
            <SistemaView currentUser={user} />
          )}
          {safeSection === 'ayuda' && <AyudaView />}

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
            setSection('pos');
          }}
        />
      )}
    </>
  );
}

export default App;
